import { createRequire } from "node:module";
import assert from "node:assert/strict";
import { MINI_APP_HTML } from "../src/miniapp.js";
import { editionPage } from "../src/edition-ui.js";
const {chromium}=createRequire(import.meta.url)("playwright");
const launch=()=>chromium.launch({headless:true,...(process.env.UI_BROWSER_PATH?{executablePath:process.env.UI_BROWSER_PATH,args:["--no-sandbox","--disable-dev-shm-usage","--single-process"]}:{})});
const today="2027-01-11",tomorrow="2027-01-12";
const groups=[{code:"220",course:2,specialty:"Туризм и гостеприимство"},{code:"221",course:2,specialty:"Туризм"}];
const lesson=(subject,startTime,endTime)=>({subject,startTime,endTime,room:"219"});
const groupDays=code=>[{date:today,status:"study",lessons:[lesson(code==="220"?"История группы":"Практика группы 221","08:30","10:05"),lesson("Туризм группы","10:25","12:00")]},{date:tomorrow,status:"unknown",lessons:[lesson("НЕПОДТВЕРЖДЁННАЯ ПАРА","08:00","10:00")]},{date:"2027-01-13",status:"free",lessons:[]}];
const tasks=[{id:1,title:"Анализ маршрута",subject:"Туризм",dueDate:today,description:"Подготовить маршрут",teacher:"Иванов",attachments:["example.pdf"]},{id:2,title:"Контрольная",subject:"История",dueDate:today,mark:5},{id:3,title:"Семинар",subject:"История",dueDate:tomorrow},{id:4,title:"Реферат",subject:"Туризм",dueDate:"2027-01-09"},{id:5,title:"Без даты",subject:"Туризм"}];
for(const {width,guest} of [{width:320,guest:false},{width:390,guest:false},{width:390,guest:true}]){
 const browser=await launch();
 try{
  const context=await browser.newContext({viewport:{width,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:"reduce"});
  const page=await context.newPage(),errors=[];let code="220",groupCalls=0,failNext=false;
  page.on("pageerror",e=>errors.push(String(e)));
  await page.clock.install({time:new Date("2027-01-11T04:30:00Z")});
  await page.route("**/*",route=>{
   const url=new URL(route.request().url());
   if(url.hostname==="telegram.org")return route.fulfill({contentType:"application/javascript",body:'window.Telegram={WebApp:{initData:"fixture",ready(){},expand(){},setHeaderColor(){},setBackgroundColor(){},HapticFeedback:{selectionChanged(){},notificationOccurred(){}},openTelegramLink(){}}};'});
   if(url.hostname!=="istis.fixture")return route.abort();
   if(url.pathname==="/")return route.fulfill({contentType:"text/html; charset=utf-8",body:editionPage(MINI_APP_HTML)});
   if(url.pathname==="/api/miniapp/data")return guest?route.fulfill({status:404,json:{ok:false}}):route.fulfill({json:{ok:true,user:{id:"fixture",firstName:"Студент",lastName:"Тестовый",monitoringActive:true},snapshot:{marks:[],dots:[],absences:[],assignments:tasks,schedule:[{date:today,lessons:[lesson("НЕ ТА ГРУППА","08:30","10:05")]}]}}});
   if(url.pathname==="/api/miniapp/group-schedule"){
    groupCalls++;const body=route.request().postDataJSON();if(failNext){failNext=false;return route.fulfill({status:503,json:{ok:false,error:"Нет связи"}})}
    if(body.action==="save")code=body.group;
    return route.fulfill({json:{ok:true,groups,selectedGroup:groups.find(g=>g.code===code),schedule:groupDays(code),generatedAt:Date.now()}});
   }
   return route.fulfill({json:{ok:true,preferences:{},admin:false,owner:false}});
  });
  await page.goto("https://istis.fixture/");await page.locator("#launchIntro").waitFor({state:"hidden"});
  await page.waitForFunction(()=>document.querySelector("#nextTitle").textContent==="История группы");
  const noOverflow=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),width+"px overflow");
  const snap=async(name)=>{await noOverflow();if(width===390&&!guest&&process.env.UI_SCREENSHOT_DIR)await page.screenshot({path:process.env.UI_SCREENSHOT_DIR+"/pulse-"+name+".png"})};
  assert.match(await page.locator("#heroLabel").innerText(),/ИДЁТ ПАРА/);assert.match(await page.locator("#countdownText").innerText(),/35 мин/);
  assert.match(await page.locator("#dayClock").innerText(),/09:30 ЕКБ/);
  assert.ok(Number(await page.locator("#lessonProgress").getAttribute("aria-valuenow"))>=63);
  assert.equal(await page.locator("#dayWeek button").count(),7);assert.equal(await page.locator("#todaySchedule").innerText(),"2 пары");
  assert.doesNotMatch(await page.locator("#home").innerText(),/НЕ ТА ГРУППА|НЕПОДТВЕРЖДЁННАЯ ПАРА/);
  assert.equal(await page.locator("#dayTaskAction").isVisible(),!guest);await snap("home");
  if(!guest){
   assert.equal(await page.locator("#dayTaskCount").innerText(),"1");await page.locator("#dayTaskAction").click();
   assert.match(await page.locator("#taskResult").innerText(),/1 из 5/);assert.match(await page.locator("#taskList").innerText(),/Анализ маршрута/);assert.doesNotMatch(await page.locator("#taskList").innerText(),/Контрольная/);
   await page.locator("#taskList summary").click();assert.ok(await page.getByText("Подготовить маршрут").isVisible());assert.match(await page.locator("#taskList").innerText(),/example.pdf/);
   await page.locator("[data-task-filter=all]").click();assert.match(await page.locator("#taskList").innerText(),/Отметка: 5/);
   await page.locator("#taskSearch").fill("семинар");assert.match(await page.locator("#taskResult").innerText(),/1 из 5/);assert.match(await page.locator("#taskList").innerText(),/Семинар/);await snap("tasks");
   await page.locator('.tab[data-tab="home"]').click();
  }
  await page.locator('#dayWeek [data-day="2027-01-12"]').click();
  assert.match(await page.locator("#calendarDetail").innerText(),/не подтверждено/);assert.doesNotMatch(await page.locator("#calendarDetail").innerText(),/НЕПОДТВЕРЖДЁННАЯ ПАРА/);
  await page.locator("#calendarToday").click();assert.match(await page.locator("#calendarDetail").innerText(),/История группы/);assert.doesNotMatch(await page.locator("#calendarDetail").innerText(),/НЕ ТА ГРУППА/);
  assert.equal(await page.locator("#calendarGrid [data-date='"+today+"']").evaluate(el=>el.classList.contains("has-task")),!guest);await snap("calendar");
  await page.locator('.tab[data-tab="home"]').click();await page.locator(guest?"#guestSchedule":"#scheduleCount").click();
  assert.match(await page.locator("#scheduleList").innerText(),/История группы/);assert.doesNotMatch(await page.locator("#scheduleList").innerText(),/НЕ ТА ГРУППА|НЕПОДТВЕРЖДЁННАЯ ПАРА/);
  await page.locator("#groupScheduleSelect").selectOption("221");await page.waitForFunction(()=>document.querySelector("#scheduleList").textContent.includes("Практика группы 221"));
  await page.locator('.tab[data-tab="home"]').click();assert.equal(await page.locator("#nextTitle").innerText(),"Практика группы 221");
  await page.clock.setSystemTime(new Date("2027-01-11T05:05:00Z"));await page.clock.runFor(15000);
  assert.equal(await page.locator("#nextTitle").innerText(),"Туризм группы");assert.match(await page.locator("#countdownText").innerText(),/20 мин/);
  assert.equal(await page.locator("#dayProgress").getAttribute("aria-valuenow"),"50");assert.equal(groupCalls,2);
  failNext=true;await page.locator("#refreshBtn").click();await page.waitForFunction(()=>document.querySelector("#daySource").textContent.includes("Последние данные"));
  assert.match(await page.locator("#daySource").innerText(),/221/);assert.equal(await page.locator("#nextTitle").innerText(),"Туризм группы");
  assert.equal(groupCalls,3);assert.deepEqual(errors,[]);await noOverflow();console.log("PASS Pulse",width,guest?"guest":"member");await context.close();
 }finally{await browser.close()}
}
