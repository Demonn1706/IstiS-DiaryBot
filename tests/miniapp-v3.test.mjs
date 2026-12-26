import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import worker from "../src/index.js";
import { chelyabinskDateKey } from "../src/group-schedule.js";
const token = "test-token";
function signed(id) {
  const p = new URLSearchParams({auth_date:String(Math.floor(Date.now()/1000)),user:JSON.stringify({id})});
  const data = [...p].sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>k+"="+v).join("\n");
  const key = createHmac("sha256","WebAppData").update(token).digest();
  p.set("hash",createHmac("sha256",key).update(data).digest("hex"));
  return p.toString();
}
test("authenticated Mini App returns complete schedule; invalid signature cannot access it", async t=>{
  const today=chelyabinskDateKey();
  t.mock.method(globalThis,"fetch",async()=>Response.json({ schemaVersion:1,days:{[today]:{groups:{"220":[]},groupStatuses:{"220":"holiday"}}} }));
  const env = {TELEGRAM_BOT_TOKEN:token,DIARY_STATE:{idFromName:()=>1,get:()=>({fetch:async()=>Response.json({group:"220"})})}};
  const req = initData => new Request("https://test.local/api/miniapp/group-schedule",{method:"POST",body:JSON.stringify({initData})});
  const response = await worker.fetch(req(signed(123)),env);
  assert.equal(response.status,200);
  const result = await response.json();
  assert.equal(result.schedule.length,21);
  assert.equal(result.schedule.find(x=>x.date===today).status,"holiday");
  assert.equal((await worker.fetch(req("invalid"),env)).status,401);
});

test("AI endpoint uses only the authorized account and complete subject statistics", async()=>{
  const marks=Array.from({length:120},(_,i)=>({subject:"История",mark:i<20?2:5,date:"2026-12-01"}));
  let saved=false, invoked=false;
  const env={TELEGRAM_BOT_TOKEN:token,DIARY_STATE:{idFromName:()=>1,get:()=>({fetch:async(url,opts)=>{
    assert.match(url,/\b(?:id|userId)=123$/);
    if(url.includes("user-snapshot"))return Response.json({marks});
    if(opts?.method==="PUT"){saved=true;return Response.json({ok:true});}
    return Response.json({messages:[]});
  }})},AI:{run:async(model,input)=>{
    invoked=true; assert.match(input.messages[0].content,/"average":null,"count":120,"ordinaryAverage":4.5/);
    return {response:"Средний балл 4,5"};
  }}};
  const req=initData=>new Request("https://worker.test/api/miniapp/ai",{method:"POST",body:JSON.stringify({initData,message:"Средний балл?"})});
  assert.equal((await worker.fetch(req("invalid"),env)).status,401);
  assert.equal(invoked,false);
  const r=await worker.fetch(req(signed(123)),env);
  assert.equal(r.status,200);assert.equal(invoked,true);assert.equal(saved,true);
  assert.equal((await r.json()).messages.at(-1).content,"Средний балл 4,5");
});


test("authenticated data returns official full-snapshot average, not ordinary mark average", async()=>{
  const marks=Array.from({length:120},()=>({subject:"История",mark:5,date:"2026-12-01"}));
  const snapshot={marks,dots:[{subject:"История",date:"2026-12-02"}],portalAverages:[{subject:"История",values:[{kind:"configured",label:"Средн. оценка 1 семестр",value:3.75}]}],scheduleAttemptedAt:Date.now()};
  const env={TELEGRAM_BOT_TOKEN:token,DIARY_STATE:{idFromName:()=>1,get:()=>({fetch:async(url,opts)=>{
    assert.match(url,/\bid=123$/); assert.ok(!opts?.method||opts.method==="GET");
    return Response.json(url.includes("user-snapshot")?snapshot:{});
  }})}};
  const req=initData=>new Request("https://worker.test/api/miniapp/data",{method:"POST",body:JSON.stringify({initData})});
  assert.equal((await worker.fetch(req("invalid"),env)).status,401);
  const res=await worker.fetch(req(signed(123)),env);
  assert.equal(res.status,200);
  const {snapshot:result}=await res.json();
  assert.equal(result.marks.length,100);
  assert.equal(result.analytics.subjects[0].count,120);
  assert.equal(result.analytics.subjects[0].average,3.75);
  assert.equal(result.analytics.subjects[0].ordinaryAverage,5);
  assert.equal(result.analytics.subjects[0].dots,1);
});
