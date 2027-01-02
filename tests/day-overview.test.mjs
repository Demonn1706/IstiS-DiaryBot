import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { createDayTools } from "../src/day-overview.js";
import { MINI_APP_HTML } from "../src/miniapp.js";
import { seasonalMiniApp } from "../src/new-year.js";
const t=createDayTools();
const at=time=>Date.parse("2027-01-11T"+time+":00+05:00");
const lesson=(subject,startTime,endTime)=>({subject,startTime,endTime,room:"219"});
const schedule=[{date:"2027-01-11",status:"study",lessons:[lesson("История","08:30","10:05"),lesson("Туризм","10:25","12:00"),lesson("Практика","12:30","14:05")]},{date:"2027-01-12",status:"study",lessons:[lesson("География","09:00","10:30")]},{date:"2027-01-13",status:"unknown",lessons:[lesson("Не подтверждено","09:00","10:30")]},{date:"2027-01-14",status:"free",lessons:[]}];
test("school timezone is consistent at midnight and malformed dates/times are not accepted",()=>{
 assert.equal(t.dateKey(Date.parse("2027-01-10T18:59:59Z")),"2027-01-10");
 assert.equal(t.dateKey(Date.parse("2027-01-10T19:00:00Z")),"2027-01-11");
 assert.equal(t.lessonTime("2027-01-11","8:30"),at("08:30"));
 for(const val of ["24:00","08:80","08:3","",null])assert.equal(t.lessonTime("2027-01-11",val),null);
 assert.equal(t.validDate("2027-02-29"),false);assert.equal(t.validDate("2028-02-29"),true);
});
test("live lesson and countdown change at real schedule boundaries",()=>{
 let m=t.overview(schedule,[],at("08:10"));assert.equal(m.next.subject,"История");assert.equal(m.active,null);assert.equal(m.countdown,"20 мин");
 m=t.overview(schedule,[],at("09:30"));assert.equal(m.active.subject,"История");assert.equal(m.countdown,"35 мин");assert.ok(Math.abs(m.activeProgress-60/95*100)<0.001);
 m=t.overview(schedule,[],at("10:05"));assert.equal(m.active,null);assert.equal(m.next.subject,"Туризм");assert.equal(m.ended,1);assert.equal(m.countdown,"20 мин");
 m=t.overview(schedule,[],at("15:00"));assert.equal(m.next.subject,"География");assert.equal(m.ended,3);assert.equal(m.upcoming[0].subject,"География");
});
test("unknown, cancelled and holiday days do not fabricate classes or free days",()=>{
 const m=t.overview([...schedule,{date:"2027-01-15",status:"cancelled",lessons:[lesson("Stale","08:00","09:00")]},{date:"2027-01-16",status:"holiday",lessons:[]}],[],at("10:00"));
 assert.equal(m.week.length,7);assert.equal(m.week[2].status,"unknown");assert.equal(m.week[2].lessons.length,0);assert.equal(m.week[3].status,"free");assert.equal(m.week[4].lessons.length,0);assert.equal(m.week[5].status,"holiday");assert.equal(m.week[6].status,"unknown");assert.equal(t.statusLabel(m.week[6]),"Нет подтверждённых данных");
});
test("official holiday overrides stale diary only within the announcement dates",()=>{
 const raw=[{date:"2027-01-09",lessons:[lesson("Старые данные","09:00","10:00")]},{date:"2027-01-11",lessons:[lesson("Первая пара","09:00","10:00")]}];
 const d=t.applyHoliday(raw,"2026-12-28","2027-01-10");const normalized=t.normalizeSchedule(d);
 assert.equal(normalized.find(x=>x.date==="2027-01-09").status,"holiday");assert.equal(normalized.find(x=>x.date==="2027-01-09").lessons.length,0);assert.equal(normalized.find(x=>x.date==="2027-01-11").lessons[0].subject,"Первая пара");assert.equal(raw[0].lessons.length,1);
 assert.equal(t.applyHoliday(raw,"2026-12-28","2028-01-10"),raw);
});
test("incomplete times cannot be counted as completed or trigger false live countdown",()=>{
 const d=[{date:"2027-01-11",lessons:[lesson("Без начала","","09:00"),lesson("Без конца","08:00",""),lesson("Неверно","12:00","11:00"),lesson("Без начала","","09:00")]}];
 const m=t.overview(d,[],at("10:00"));assert.equal(m.active,null);assert.equal(m.next.subject,"Неверно");assert.equal(m.ended,0);assert.equal(m.knownTimes,0);assert.equal(m.day.lessons.length,3);assert.equal(m.upcoming.some(x=>x.subject==="Без конца"),false);
});
test("assignment filters distinguish date, mark and title without claiming completion",()=>{
 const rows=[{id:1,title:"Анализ маршрута",subject:"Туризм",dueDate:"2027-01-11",mark:null},{id:2,title:"Контрольная",subject:"История",dueDate:"2027-01-11",mark:5},{id:3,title:"Семинар",dueDate:"2027-01-13"},{id:4,title:"Реферат",dueDate:"2027-01-09"},{id:5,title:"Практика",dueDate:""},{id:6,title:"Тест",dueDate:"2027-01-18"},{id:1,title:"Дубликат",dueDate:"2027-01-11"}];
 const tasks=t.taskList(rows,at("10:00"));assert.equal(tasks.length,6);assert.deepEqual(t.filterTasks(tasks,"today","",at("10:00")).map(x=>x.id),[1]);assert.equal(t.filterTasks(tasks,"unmarked","",at("10:00")).length,5);assert.deepEqual(t.filterTasks(tasks,"week","",at("10:00")).map(x=>x.id),[1,2,3]);assert.equal(t.filterTasks(tasks,"past","",at("10:00"))[0].id,4);assert.equal(t.filterTasks(tasks,"undated","",at("10:00"))[0].id,5);assert.equal(t.filterTasks(tasks,"all","ТУРИЗМ",at("10:00"))[0].id,1);assert.equal(t.overview(schedule,rows,at("10:00")).unmarkedToday,1);
});
test("browser embeds the same tested model and preserves date-bounded seasonal notice",()=>{
 assert.ok(MINI_APP_HTML.includes(createDayTools.toString()));
 assert.match(MINI_APP_HTML,/function effectiveSchedule\(\)/);
 for(const [,script] of MINI_APP_HTML.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(script);
 const winter=seasonalMiniApp(MINI_APP_HTML,"2027-01-02");assert.match(winter,/data-holiday-start="2026-12-28" data-holiday-end="2027-01-10"/);
});
