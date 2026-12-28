import test from "node:test";
import assert from "node:assert/strict";
import {createHmac} from "node:crypto";
import worker,{DiaryState} from "../src/index.js";
const token="dummy-token";
function signed(id){const p=new URLSearchParams({auth_date:String(Math.floor(Date.now()/1000)),user:JSON.stringify({id})});const data=[...p].sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>k+'='+v).join('\n');p.set('hash',createHmac('sha256',createHmac('sha256','WebAppData').update(token).digest()).update(data).digest('hex'));return p.toString();}

function harness(t){
  const events=[],values=new Map();
  const storage={get:k=>structuredClone(values.get(k)),put:(k,v)=>values.set(k,structuredClone(v)),
    delete:k=>values.delete(k),transaction:fn=>fn(storage)};
  const env={TELEGRAM_USER_ID:"1",TELEGRAM_BOT_TOKEN:token,WEBHOOK_SECRET:"local"};
  const state=new DiaryState({storage},env);
  const stub={fetch:(url,init)=>state.fetch(new Request(url,init))};
  env.DIARY_STATE={idFromName:n=>n,get:()=>stub};
  t.mock.method(globalThis,"fetch",async(url,init)=>{
    const method=String(url).split("/").at(-1),payload=JSON.parse(init.body);
    events.push({method,...payload});
    return Response.json({ok:true,result:method==="getChat"?{type:"private",id:payload.chat_id,username:"account"+payload.chat_id}:true});
  });
  const api=(id,action,fields={})=>worker.fetch(new Request("https://test/api/miniapp/edition",{method:"POST",
    body:JSON.stringify({initData:signed(id),action,...fields})}),env);
  const update=async(id,text,data,chatId=id)=>{
    const message={chat:{type:"private",id:chatId},from:{id},text,message_id:7};
    const body=data?{callback_query:{data,id:crypto.randomUUID(),from:{id},message}}:{message};
    const before=events.length;
    const r=await worker.fetch(new Request("https://test/telegram",{method:"POST",headers:{"X-Telegram-Bot-Api-Secret-Token":"local"},body:JSON.stringify(body)}),env);
    assert.equal(r.status,200);
    return events.slice(before).filter(x=>["sendMessage","editMessageText"].includes(x.method)).at(-1);
  };
  const msg=(id,text)=>update(id,text);
  const click=(id,data,chat)=>update(id,"",data,chat);
  const ask=async(op,id)=>(await msg(1,"/"+op+"admin "+id)).reply_markup.inline_keyboard[0][0].callback_data;
  const grant=async id=>click(1,await ask("add",id));
  return {env,stub,api,events,storage,click,msg,ask,grant};
}

test("only owner in a private chat can confirm one unexpired role change",async t=>{
  const {storage,msg,ask,click,api,stub}=harness(t);
  assert.match((await msg(2,"/myid")).text,/<code>2<\/code>/);
  assert.match((await msg(1,"/addadmin 1")).text,/другого/);
  assert.match((await msg(1,"/addadmin @name")).text,/числовой/);
  const old=await ask("add",3),pending=await ask("add",2);
  assert.ok(pending.length<=64);
  assert.match((await click(1,old)).text,/устарело/);
  await click(2,pending);await click(1,pending,2);
  assert.equal((await api(2,"overview")).status,403);
  const button=await click(1,pending);
  assert.match(button.text,/Назначен/);
  assert.match((await click(1,pending)).text,/устарело/);
  assert.match((await msg(1,"/admins")).text,/@account2/);
  for(const cmd of ["/admins","/addadmin 3","/deladmin 1","/deladmin 2"])
    assert.match((await msg(2,cmd)).text,/только владельцу/);
  const denied=await stub.fetch("https://diary-state/team",{method:"POST",body:JSON.stringify({action:"prepare",actor:"2",target:"3",op:"add"})});
  assert.equal(denied.status,403);
  const expired=await ask("add",3);
  storage.put("teamPending",{...storage.get("teamPending"),expires:0});
  assert.match((await click(1,expired)).text,/устарело/);
  const cancel=await ask("del",2);
  await click(1,cancel.replace("|confirm|","|cancel|"));
  assert.match((await click(1,cancel)).text,/устарело/);
  assert.deepEqual(Object.keys(storage.get("botAdmins")),["2"]);
});

test("delegated admins can manage normal monitoring, never other admins, owner or global configuration",async t=>{
  const {grant,msg,click,api,events,storage,ask}=harness(t);
  await grant(2);await grant(3);
  storage.put("users",Object.fromEntries([1,2,3,4].map(id=>[id,{userId:String(id),active:true,encryptedCredentials:"secret",lastError:"internal message"}])));
  const panel=await msg(2,"/admin");
  assert.doesNotMatch(JSON.stringify(panel),/secret|internal message|team\||a\|toggle\|[123]/);
  assert.match(JSON.stringify(panel),/a\|toggle\|4/);
  for(const id of [1,2,3,4])await click(2,"a|toggle|"+id);
  assert.deepEqual(Object.values(storage.get("users")).map(x=>x.active),[true,true,true,false]);
  const overview=await (await api(2,"overview")).json();
  assert.equal(overview.owner,false);assert.equal(overview.admin,true);
  for(const action of ["theme","draft","team"])assert.equal((await api(2,action,{admin:true,owner:true,id:1})).status,403);
  for(const cmd of ["/broadcast test","/push"])assert.match((await msg(2,cmd)).text,/владельцу/);
  await msg(2,"/journal");await msg(2,"/start");
  assert.ok(!events.some(e=>["setWebhook","setMyName","setMyDescription"].includes(e.method)));
  assert.equal(storage.get("pendingBroadcast"),undefined);
  assert.equal((await api(1,"theme",{enabled:false})).status,200);
  assert.equal((await (await api(1,"visit")).json()).owner,true);
  await click(1,await ask("del",2));
  assert.equal((await api(2,"overview")).status,403);
  await click(2,"a|toggle|4");
  assert.equal(storage.get("users")["4"].active,false);
  assert.match((await msg(2,"/tickets")).text,/только администратору/);
});

test("ticket recipients are isolated per admin, removal clears pending replies",async t=>{
  const {grant,msg,ask,click,storage,events}=harness(t);
  await grant(2);await grant(3);
  storage.put("supportTickets",Object.fromEntries([101,102].map(id=>[id,{id,chatId:""+id,userId:""+id,status:"open",messages:[]}])));
  await click(2,"t|reply|101");await click(3,"t|reply|102");
  await msg(2,"ответ А");await msg(3,"ответ Б");
  assert.ok(events.some(e=>e.chat_id==="101"&&e.text.includes("ответ А")));
  assert.ok(events.some(e=>e.chat_id==="102"&&e.text.includes("ответ Б")));
  await click(2,"t|reply|102");await click(1,await ask("del",2));
  assert.equal(storage.get("support:reply:2"),undefined);
  await click(2,"t|close|102");
  assert.equal(storage.get("supportTickets")["102"].status,"open");
  await click(3,"t|close|102");
  assert.equal(storage.get("supportTickets")["102"].status,"closed");
});

test("owner can use the user list to grant and revoke, staff cannot reuse these controls", async t=>{
  const {storage,msg,click,api}=harness(t);
  storage.put("users",{1:{userId:"1",active:true,encryptedCredentials:"dummy"},4:{userId:"4",active:true,encryptedCredentials:"dummy"}});
  const first=await msg(1,"/admin");
  assert.doesNotMatch(JSON.stringify(first),/team\|add\|1/);
  const grant=first.reply_markup.inline_keyboard.flat().find(b=>b.callback_data==="team|add|4");
  const prompt=await click(1,grant.callback_data);
  const yes=prompt.reply_markup.inline_keyboard[0][0].callback_data;
  await click(1,yes);
  assert.equal((await api(4,"overview")).status,200);
  assert.equal(await click(4,"team|add|5"),undefined);
  const list=await click(1,"team|list|0");
  const revoke=await click(1,list.reply_markup.inline_keyboard[0][0].callback_data);
  await click(1,revoke.reply_markup.inline_keyboard[0][0].callback_data);
  assert.equal((await api(4,"overview")).status,403);
  await click(1,yes);
  assert.equal((await api(4,"overview")).status,403);
});
