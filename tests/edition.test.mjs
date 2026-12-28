import test from "node:test";
import assert from "node:assert/strict";
import {createHmac} from "node:crypto";
import vm from "node:vm";
import worker,{DiaryState} from "../src/index.js";
import {studentReport,timetableDelta,recordError} from "../src/edition.js";
import {editionPage} from "../src/edition-ui.js";
import {MINI_APP_HTML} from "../src/miniapp.js";
import {seasonalMiniApp} from "../src/new-year.js";
const token="test-token";
function signed(id){const p=new URLSearchParams({auth_date:String(Math.floor(Date.now()/1000)),user:JSON.stringify({id})});const data=[...p].sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>k+'='+v).join('\n');p.set('hash',createHmac('sha256',createHmac('sha256','WebAppData').update(token).digest()).update(data).digest('hex'));return p.toString();}

test("year uses the full dated snapshot, separates report period, sorts open deadlines",()=>{
 const marks=Array.from({length:110},()=>({date:"2026-11-12",mark:5,subject:"История"}));
 marks.push({date:"2027-01-03",mark:"3",subject:"История"},{date:"2026-12-22",mark:"."});
 const r=studentReport({marks,range:{start:"2027-01-01T00:00"},absences:[{date:"2026-11-14"}],
 assignments:[{dueDate:"2027-01-07"},{dueDate:"2027-01-05",mark:5},{dueDate:"2027-01-06"}]},"2027-01-04");
 assert.equal(r.year.count,110);assert.equal(r.year.fives,110);assert.equal(r.year.absences,1);
 assert.equal(r.subjects[0].average,3);assert.equal(r.months.length,2);
 assert.equal(r.deadline.dueDate,"2027-01-06");
 assert.equal(studentReport({}).year.best,null);
});
test("no alert on first scan, temporary missing PDFs, changing group or rolling window",()=>{
 const d="2027-01-13";
 const data=room=>({days:{[d]:{groups:{220:[{room,subject:"Физика"}]}}}});
 const run=(feed,b,group="220",today="2027-01-11")=>timetableDelta(feed,group,b,today);
 const first=run(data(1));
 assert.deepEqual(first.changes,[]);
 const gap=run({},first.baseline);
 assert.deepEqual(gap.changes,[]);
 assert.deepEqual(run(data(1),gap.baseline,"220","2027-01-12").changes,[]);
 const changed=run(data(2),gap.baseline);
 assert.deepEqual(changed.changes,["13.01"]);
 assert.deepEqual(run(data(2),changed.baseline).changes,[]);
 assert.deepEqual(run(data(2),{...first.baseline,group:"221"}).changes,[]);
});
test("browser scripts compile with and without winter layer",()=>{
 for(const page of [MINI_APP_HTML,seasonalMiniApp(MINI_APP_HTML,"2027-01-01")]){
  const html=editionPage(page);
  for(const s of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(s[1]);
  assert.ok(html.includes('id="edModal"'));
 }
});
function setup(){
 const values=new Map();
 const storage={get:k=>values.get(k),put:(k,v)=>values.set(k,v),delete:k=>values.delete(k),transaction:fn=>fn(storage)};
 const state=new DiaryState({storage});
 const stub={fetch:(url,init)=>state.fetch(new Request(url,init))};
 const env={TELEGRAM_USER_ID:"1",TELEGRAM_BOT_TOKEN:token,WEBHOOK_SECRET:"local",DIARY_STATE:{idFromName:n=>n,get:()=>stub}};
 const api=(id,action,fields={})=>worker.fetch(new Request("https://test/api/miniapp/edition",{method:"POST",body:JSON.stringify({initData:id?signed(id):"",action,...fields})}),env);
 return {api,env,storage};
}
test("admin metrics and theme are restricted, errors are sanitized, activity is unique",async()=>{
 const {api,storage}=setup();
 assert.equal((await api(null,"visit")).status,401);
 for(const action of ["overview","theme","draft"])assert.equal((await api(2,action)).status,403);
 await api(2,"visit");await api(2,"visit");
 await recordError(storage,"HTTP 403 private content");
 await api(1,"theme",{enabled:false});
 const overview=await (await api(1,"overview")).json();
 assert.equal(overview.online,2);assert.equal(overview.enabled,false);assert.equal(overview.errors[0].label,"HTTP 403");
 assert.equal((await api(1,"draft",{message:"ok",url:"http://example.org",label:"test"})).status,400);
});
test("only owner gets draft, only current confirmation works once, URL button survives",async t=>{
 const {api,env,storage}=setup(),sent=[];
 storage.put("users",{2:{chatId:2,active:true,encryptedCredentials:"test"},3:{chatId:3,active:false,encryptedCredentials:"test"}});
 t.mock.method(globalThis,"fetch",async(url,init)=>{
   if(String(url).endsWith("sendMessage"))sent.push(JSON.parse(init.body));
   return Response.json({ok:true});
 });
 const confirm=async data=>worker.fetch(new Request("https://test/telegram",{method:"POST",headers:{"X-Telegram-Bot-Api-Secret-Token":"local"},body:JSON.stringify({callback_query:{id:crypto.randomUUID(),data,from:{id:1},message:{chat:{id:1,type:"private"},message_id:4}}})}),env);
 const draft=async()=>{
  assert.equal((await api(1,"draft",{message:"Test",url:"https://example.org",label:"site"})).status,200);
  return sent.at(-1).reply_markup.inline_keyboard[0][0].callback_data;
 };
 const old=await draft(),next=await draft();
 await confirm(old);assert.deepEqual(sent.map(s=>s.chat_id),["1","1"]);
 await confirm(next);await confirm(next);
 assert.deepEqual(sent.map(s=>s.chat_id),["1","1",2]);
 assert.equal(sent.at(-1).reply_markup.inline_keyboard[0][0].url,"https://example.org");
});
