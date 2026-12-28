import test from "node:test";
import assert from "node:assert/strict";
import worker,{DiaryState} from "../src/index.js";
import {growthStats} from "../src/growth.js";
import {chelyabinskDateKey} from "../src/group-schedule.js";
import vm from "node:vm";

function setup(){
 const values=new Map();
 const storage={get:k=>structuredClone(values.get(k)),put:(k,v)=>values.set(k,structuredClone(v)),delete:k=>values.delete(k),transaction:fn=>fn(storage)};
 const state=new DiaryState({storage});
 const stub={fetch:(url,init)=>state.fetch(new Request(url,init))};
 const env={TELEGRAM_USER_ID:"1",TELEGRAM_BOT_TOKEN:"test-token",WEBHOOK_SECRET:"local",DIARY_STATE:{idFromName:n=>n,get:()=>stub}};
 const growth=async(id,action,code)=>(await stub.fetch("https://diary-state/growth",{method:"POST",body:JSON.stringify({id,action,code})})).json();
 return {growth,env,storage};
}
test("private referrals are stable, unique, first-touch only, and never identify friends",async()=>{
 const {growth,storage}=setup();
 storage.put("users",{88:{active:true}});
 const owner=await growth("1","invite");
 assert.match(owner.link,/^https:\/\/t.me\/IstiS_DiaryBot\?start=r_[a-f0-9]{24}$/);
 const other=await growth("3","invite");
 for(const id of ["1","2","2","88"])await growth(id,"start",owner.code);
 await growth("2","start",other.code);
 await growth("4","start","invalid");
 await growth("4","start",owner.code);
 const card=await growth("1","invite");
 assert.deepEqual(card,{...owner,count:1});
 assert.equal((await growth("3","invite")).count,0);
 const stats=await growthStats(storage);
 assert.equal(stats.today,2);assert.equal(stats.referred,1);
 await growth("1","remove");
 assert.notEqual((await growth("1","invite")).code,owner.code);
 await growth("5","start",owner.code);
 assert.equal((await growthStats(storage)).referred,1);
});
test("private start does not create credentials or a pairing link until requested",async t=>{
 const {env,storage}=setup();
 const sent=[];
 t.mock.method(globalThis,"fetch",async(url,init)=>{
   if(String(url).endsWith("sendMessage"))sent.push(JSON.parse(init.body));
   return Response.json({ok:true});
 });
 async function message(id,text){
   const result=await worker.fetch(new Request("https://test/telegram",{method:"POST",headers:{"X-Telegram-Bot-Api-Secret-Token":"local"},body:JSON.stringify({message:{chat:{id,type:"private"},from:{id},text}})}),env);
   assert.equal(result.status,200);return sent.at(-1);
 }
 const invite=await message(100,"/invite");
 const ref=invite.text.match(/start=(r_[a-f0-9]+)/)[1];
 const welcome=await message(123,"/start "+ref);
 assert.ok(welcome.reply_markup.inline_keyboard[0][0].web_app.url.includes("/join"));
 assert.equal(storage.get("connectCodes"),undefined);
 assert.ok((await message(100,"/invite")).text.includes("· 1"));
 assert.match((await message(123,"/connect")).text,/connect\?code=/);
 assert.equal(Object.keys(storage.get("connectCodes")).length,1);
});
const get=path=>worker.fetch(new Request("https://test"+path),{});
test("public routes omit private fields, limit schedule to one valid group and preserve unknown days",async t=>{
 const dates=Array.from({length:21},(_,i)=>chelyabinskDateKey(Date.now()+i*86400000));
 const days=Object.fromEntries(dates.slice(0,-1).map(date=>[date,{groups:{220:[{room:"19",subject:"История",marks:["private"],assignments:["private"]}],221:[{subject:"other group"}]}}]));
 t.mock.method(globalThis,"fetch",async()=>Response.json({schemaVersion:1,days}));
 assert.equal((await get("/public/schedule?group=xxx")).status,400);
 const data=await (await get("/public/schedule?group=220")).json();
 assert.equal(data.days.length,21);
 assert.ok(data.days.some(d=>d.lessons[0]?.subject==="История"));
 assert.doesNotMatch(JSON.stringify(data),/private|other group|assignments|marks/);
 const html=await (await get("/join?ref=%3Cscript%3E")).text();
 assert.ok(html.includes("Выбери группу"));assert.ok(!html.includes("initData"));
 new vm.Script(html.match(/<script>([\s\S]*?)<\/script>/)[1]);
});
test("story media and QR are accessible, personal details require Telegram signature",async()=>{
 for(const name of ["campus","diary"]){
   const response=await get("/invite/"+name+".jpg");
   assert.equal(response.headers.get("content-type"),"image/jpeg");
   assert.equal(new Uint8Array(await response.arrayBuffer())[0],255);
 }
 assert.equal((await get("/invite/qr.svg?ref=no")).status,400);
 assert.match(await (await get("/invite/qr.svg")).text(),/<svg/);
 const r=await worker.fetch(new Request("https://test/api/miniapp/edition",{method:"POST",body:'{"action":"invite","id":"1"}'}),{});
 assert.equal(r.status,401);
});
