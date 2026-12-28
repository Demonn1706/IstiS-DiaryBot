import test from "node:test";
import assert from "node:assert/strict";
import worker, { DiaryState } from "../src/index.js";

function harness(t) {
  const values = new Map(), events = [];
  const storage = {
    get: k => structuredClone(values.get(k)),
    put: (k,v) => values.set(k,structuredClone(v)),
    delete: k => values.delete(k),
    transaction: fn => fn(storage)
  };
  const env = { TELEGRAM_USER_ID:"1", TELEGRAM_BOT_TOKEN:"test-token", WEBHOOK_SECRET:"secret" };
  const state = new DiaryState({storage},env);
  let storageError = false, fault = () => null;
  env.DIARY_STATE = { idFromName: n=>n, get:()=>({fetch:(url,init)=>{
    events.push({method:"storage",path:new URL(url).pathname});
    if(storageError) throw new Error("storage offline");
    return state.fetch(new Request(url,init));
  }}) };
  t.mock.method(globalThis,"fetch",async(url,init)=>{
    const method = String(url).split("/").at(-1);
    const payload = JSON.parse(init.body);
    events.push({method,payload});
    assert.ok(init.signal instanceof AbortSignal);
    const failure = fault(method,payload);
    if(failure instanceof Error) throw failure;
    return failure ?? Response.json({ok:true,result:true});
  });
  const click = async(data,{id=1,chat=id,type="private",ctx,secret="secret"}={})=>{
    const from = events.length;
    const response = await worker.fetch(new Request("https://test/telegram",{
      method:"POST",headers:{"X-Telegram-Bot-Api-Secret-Token":secret},
      body:JSON.stringify({callback_query:{id:crypto.randomUUID(),data,from:{id},message:{chat:{id:chat,type},message_id:7}}})
    }),env,ctx);
    return {response,calls:()=>events.slice(from)};
  };
  return {click,storage,fail:fn=>fault=fn,offline:()=>storageError=true};
}
const apiError = (description,status=400) => Response.json({ok:false,description},{status});

test("all callback families acknowledge exactly once before storage or screen work",async t=>{
  const {click,storage}=harness(t);
  storage.put("users",{2:{userId:"2",chatId:2,active:true,encryptedCredentials:"unchanged"}});
  for(const button of ["m|home","g|page|0","j|dates|0|all","e|new","s|toggle|mark","a|refresh","r|delete|missing","b|cancel|missing","t|list","team|list|0","obsolete"]){
    const {response,calls}=await click(button);
    assert.equal(response.status,200,button);
    const events=calls();
    assert.equal(events[0].method,"answerCallbackQuery",button);
    assert.equal(events.filter(x=>x.method==="answerCallbackQuery").length,1,button);
    assert.ok(events.some(x=>["editMessageText","sendMessage"].includes(x.method)),button);
  }
  assert.equal(storage.get("users")["2"].encryptedCredentials,"unchanged");
});
test("expired callbacks are consumed without applying an old mutation",async t=>{
  const {click,storage,fail}=harness(t);
  fail(method=>method==="answerCallbackQuery"?apiError("Bad Request: query is too old and response timeout expired or query ID is invalid"):null);
  const {response,calls}=await click("s|toggle|mark");
  assert.equal(response.status,200);
  assert.deepEqual(calls().map(x=>x.method),["answerCallbackQuery"]);
  assert.equal(storage.get("userPreferences"),undefined);
});
test("transient callback API failure does not stop navigation or cause a second answer",async t=>{
  const {click,fail}=harness(t);
  fail(method=>method==="answerCallbackQuery"?new Error("network unavailable"):null);
  const {response,calls}=await click("g|page|0");
  assert.equal(response.status,200);
  assert.equal(calls().filter(x=>x.method==="answerCallbackQuery").length,1);
  assert.ok(calls().some(x=>x.method==="editMessageText"));
});
test("unchanged screen is successful and failed actions return visible feedback",async t=>{
  const {click,fail,offline}=harness(t);
  fail(method=>method==="editMessageText"?apiError("Bad Request: message is not modified"):null);
  let result=await click("a|refresh");
  assert.equal(result.response.status,200);
  assert.ok(!result.calls().some(x=>x.method==="sendMessage"));
  fail(()=>null);
  offline();
  result=await click("s|toggle|mark");
  assert.equal(result.response.status,200);
  assert.ok(result.calls().some(x=>x.method==="sendMessage"&&/Не удалось/.test(x.payload.text)));
  result=await click("m|group");
  assert.equal(result.response.status,200);
  assert.ok(result.calls().some(x=>x.method==="sendMessage"&&/Не удалось/.test(x.payload.text)));
});
test("background navigation returns 200, stays alive and never bypasses private owner guard",async t=>{
  const {click}=harness(t);
  const pending=[];
  const result=await click("g|page|0",{ctx:{waitUntil:p=>pending.push(p)}});
  assert.equal(result.response.status,200);
  assert.equal(pending.length,1);
  await Promise.all(pending);
  assert.ok(result.calls().some(x=>x.method==="editMessageText"));
  for (const [data,opts] of [["team|list|0",{id:2}],["b|confirm|anything",{id:2}],["a|refresh",{chat:2}],["s|toggle|mark",{type:"group"}]]){
    const denied=await click(data,opts);
    assert.equal(denied.response.status,200);
    assert.deepEqual(denied.calls().map(x=>x.method),["answerCallbackQuery"]);
  }
  const unsigned=await click("team|list|0",{secret:"wrong"});
  assert.equal(unsigned.response.status,401);
  assert.equal(unsigned.calls().length,0);
});
