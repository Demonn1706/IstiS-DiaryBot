import { createRequire } from "node:module";
import assert from "node:assert/strict";
import { MINI_APP_HTML } from "../src/miniapp.js";
import { editionPage } from "../src/edition-ui.js";
import { seasonalMiniApp } from "../src/new-year.js";
const { chromium }=createRequire(import.meta.url)("playwright");
const launch=()=>chromium.launch({headless:true,...(process.env.UI_BROWSER_PATH?{executablePath:process.env.UI_BROWSER_PATH,args:["--no-sandbox","--disable-dev-shm-usage","--single-process"]}:{})});
const tomorrow=new Date(Date.now()+29*3600e3).toISOString().slice(0,10),today=new Date(Date.now()+5*3600e3).toISOString().slice(0,10);
const subject="Предоставление туроператорских услуг";
const lessons=[{subject,startTime:"10:25",endTime:"12:00",room:"219",number:2},{subject:"Историко-культурное наследие региона",startTime:"12:30",endTime:"14:05",room:"404",number:3}];
const schedule=[{date:today,status:"free",lessons:[]},{date:tomorrow,status:"study",lessons}];
const fixture={ok:true,user:{id:"fixture",firstName:"Студент",lastName:"Тестовый",monitoringActive:true,schoolId:"1"},snapshot:{marks:[{subject,mark:5,date:today},{subject:"Историко-культурное наследие региона",mark:4,date:today}],dots:[{subject,value:"•",date:today}],absences:[],assignments:[{subject,title:"Подготовить анализ туристического маршрута",dueDate:tomorrow}],schedule}};
const group={code:"220",course:2,specialty:"Туризм и гостеприимство"};
for(const {width,winter,guest} of [{width:320,winter:true,guest:false},{width:390,winter:false,guest:false},{width:390,winter:true,guest:true},{width:768,winter:false,guest:false}]){
 const browser=await launch();
 try{
  const context=await browser.newContext({viewport:{width,height:844},deviceScaleFactor:1,isMobile:width<600,hasTouch:true,reducedMotion:"reduce"});
  const page=await context.newPage(),errors=[];let guestPending=guest;
  page.on("pageerror",e=>errors.push(String(e)));
  await page.route("**/*",async route=>{
   const url=new URL(route.request().url());
   if(url.hostname==="telegram.org")return route.fulfill({contentType:"application/javascript",body:'window.Telegram={WebApp:{initData:"fixture",ready(){},expand(){},setHeaderColor(){},setBackgroundColor(){},HapticFeedback:{selectionChanged(){},notificationOccurred(){}},openTelegramLink(){}}};'});
   if(url.hostname!=="istis.fixture")return route.abort();
   if(url.pathname==="/")return route.fulfill({contentType:"text/html; charset=utf-8",body:editionPage(winter?seasonalMiniApp(MINI_APP_HTML,"2027-01-02"):MINI_APP_HTML)});
   if(url.pathname==="/api/miniapp/data"){
    if(guestPending){guestPending=false;return route.fulfill({status:404,json:{ok:false}})}
    return route.fulfill({json:fixture});
   }
   if(url.pathname==="/api/miniapp/group-schedule")return route.fulfill({json:{ok:true,groups:[group],selectedGroup:group,schedule,generatedAt:Date.now()}});
   if(url.pathname==="/api/miniapp/mail")return route.fulfill({json:{ok:true,rows:[{id:1,subject:"Задание к следующему практическому занятию",author:"Преподаватель",sent:today}],unreadIds:["1"],totalItems:1}});
   if(url.pathname==="/api/miniapp/notifications")return route.fulfill({json:{ok:true,notifications:[{title:"Новая оценка",detail:subject,date:today,createdAt:Date.now()}]}});
   if(url.pathname==="/api/miniapp/ai")return route.fulfill({json:{ok:true,messages:[{role:"user",content:"Какие пары завтра?"},{role:"assistant",content:"Завтра в 10:25 — "+subject+". Аудитория 219."}]}});
   return route.fulfill({json:{ok:true,preferences:{},admin:false,owner:false}});
  });
  await page.goto("https://istis.fixture/");
  await page.locator("#launchIntro").waitFor({state:"hidden"});
  await page.evaluate(()=>document.documentElement.style.setProperty("--tg-safe-area-inset-bottom","34px"));
  if(guest){
   assert.ok(await page.locator("#guestSchedule").isVisible());assert.ok(!(await page.locator("#scheduleCount").isVisible()));
   await page.locator("#guestSchedule").click();assert.equal(await page.locator(".screen.active").getAttribute("id"),"schedule");
   await page.locator('.tab[data-tab="home"]').click();
   await page.locator("#refreshBtn").click();await page.waitForFunction(()=>document.querySelector("#profileName").textContent==="Студент Тестовый");
   assert.ok(await page.locator("#scheduleCount").isVisible());assert.ok(!(await page.locator("#guestSchedule").isVisible()));
  }else await page.waitForFunction(()=>document.querySelector("#profileName").textContent==="Студент Тестовый");
  const snap=async(name)=>{
   await page.evaluate(()=>window.scrollTo(0,0));
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`horizontal overflow in ${name}, ${width}px`);
   if(process.env.UI_SCREENSHOT_DIR&&width===390&&!winter)await page.screenshot({path:process.env.UI_SCREENSHOT_DIR+`/${name}.png`});
  };
  assert.ok(await page.evaluate(()=>document.querySelector(".quick").getBoundingClientRect().top<document.querySelector("#subjectStats").getBoundingClientRect().top));
  await snap("home");
  if(process.env.UI_SCREENSHOT_DIR&&width===390&&!winter){await page.locator(".quick").evaluate(el=>el.scrollIntoView({block:"start"}));await page.screenshot({path:process.env.UI_SCREENSHOT_DIR+"/modules.png"});await page.evaluate(()=>window.scrollTo(0,0));}
  await page.locator("#scheduleCount").click();assert.equal(await page.locator(".screen.active").getAttribute("id"),"schedule");await snap("schedule");
  await page.locator('.tab[data-tab="home"]').click();await page.locator("#taskCount").click();assert.equal(await page.locator(".screen.active").getAttribute("id"),"tasks");await snap("tasks");
  for(const name of ["calendar","grades","mail","notifications"]){await page.locator(`.tab[data-tab="${name}"]`).click();await page.waitForTimeout(100);await snap(name)}
  await page.locator('.tab[data-tab="home"]').click();await page.locator('.quick-card[data-go="ai"]').click();await page.waitForTimeout(100);await snap("ai");
  await page.locator("#avatar").click();assert.equal(await page.locator(".screen.active").getAttribute("id"),"profile");await snap("profile");
  assert.deepEqual(errors,[]);await context.close();
  console.log(`PASS Horizon ${width}px ${winter?"winter":"normal"}${guest?" guest-to-member":""}`);
 }finally{await browser.close()}
}
