import { createRequire } from "node:module";
import assert from "node:assert/strict";
import { MINI_APP_HTML } from "../src/miniapp.js";
import { seasonalMiniApp } from "../src/new-year.js";
import { editionPage } from "../src/edition-ui.js";
const { chromium }=createRequire(import.meta.url)("playwright");
const launch=()=>chromium.launch({headless:true,...(process.env.UI_BROWSER_PATH?{executablePath:process.env.UI_BROWSER_PATH,args:["--no-sandbox","--disable-dev-shm-usage","--single-process"]}:{})});
const fixture={ok:true,user:{id:"fixture",firstName:"Студент",monitoringActive:true},snapshot:{marks:[{subject:"История",mark:5,date:"2026-12-25"}],dots:[],absences:[],assignments:[],schedule:[]}};
const pageHtml=editionPage(seasonalMiniApp(MINI_APP_HTML,"2027-01-02"));
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
for(const name of ["success","guest","offline","outside-telegram","skip","watchdog","reduced-motion"]){
 const browser=await launch();
 try{
  const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:name==="reduced-motion"?"reduce":"no-preference"});
  try{
   const page=await context.newPage(),errors=[];let requests=0;
   page.on("pageerror",e=>errors.push(String(e)));
   await page.route("**/*",async route=>{
    const url=new URL(route.request().url());
    if(url.hostname==="telegram.org")return route.fulfill({contentType:"application/javascript",body:`window.Telegram={WebApp:{initData:${JSON.stringify(name==="outside-telegram"?"":"fixture")},ready(){},expand(){},setHeaderColor(){},setBackgroundColor(){},HapticFeedback:{selectionChanged(){},notificationOccurred(){}}}};`});
    if(url.hostname!=="istis.fixture")return route.abort();
    if(url.pathname==="/")return route.fulfill({contentType:"text/html; charset=utf-8",body:pageHtml});
    if(url.pathname==="/api/miniapp/data"){
     requests++;
     if(name==="watchdog"&&requests===1)await sleep(6500);
     else if(name==="skip"&&requests===1)await sleep(1800);
     else if(name==="success"&&requests===1)await sleep(700);
     if(name==="offline")return route.abort("failed");
     if(name==="guest")return route.fulfill({status:404,json:{ok:false}});
     return route.fulfill({json:fixture});
    }
    if(url.pathname==="/api/miniapp/group-schedule"){
     if(name==="success")await sleep(500);
     return route.fulfill({json:{ok:true,groups:[],selectedGroup:null,schedule:[]}});
    }
    return route.fulfill({json:{ok:true,messages:[],notifications:[],settings:{},preferences:{}}});
   });
   await page.goto("https://istis.fixture/",{waitUntil:"domcontentloaded"});
   const intro=page.locator("#launchIntro");
   if(name==="success"){
    await page.waitForFunction(()=>document.querySelector("#introStatus").textContent.includes("дневника"));
    assert.equal(await intro.isVisible(),true);
    assert.equal(await page.locator("main.app").evaluate(e=>e.inert),true);
    if(process.env.UI_SCREENSHOT_DIR)await page.screenshot({path:process.env.UI_SCREENSHOT_DIR+"/intro.png"});
    await page.waitForFunction(()=>document.querySelector("#introStatus").textContent.includes("расписание"));
   }
   if(name==="skip")await page.locator("#introSkip").click();
   await intro.waitFor({state:"hidden",timeout:7000});
   assert.equal(await page.locator("main.app").evaluate(e=>e.inert),false);
   assert.equal(await page.locator("nav.tabs").evaluate(e=>e.inert),false);
   if(name==="watchdog")assert.equal(await page.locator("#profileName").textContent(),"—");
   if(name==="success"||name==="skip"||name==="watchdog"||name==="reduced-motion"){
    await page.waitForFunction(()=>document.querySelector("#profileName").textContent==="Студент");
    const motion=await page.locator("#home").evaluate(el=>getComputedStyle(el).animationName);
    assert.equal(motion,name==="reduced-motion"?"none":"motionScreen");
    if(name==="success"){
     await page.locator("#refreshBtn").click();
     await page.waitForFunction(()=>!document.querySelector("#refreshBtn").disabled);
     assert.equal(requests,2);
     if(process.env.UI_SCREENSHOT_DIR)await page.screenshot({path:process.env.UI_SCREENSHOT_DIR+"/home.png"});
    }
   }
   if(name==="guest")assert.equal(await page.locator("#nextTitle").textContent(),"Выбери группу");
   if(name==="offline")assert.equal(await page.locator("#nextTitle").textContent(),"Не удалось загрузить данные");
   if(name==="outside-telegram")assert.equal(await page.locator("#nextTitle").textContent(),"Открой ISTIS в Telegram");
   await page.locator('.tab[data-tab="grades"]').click();
   assert.equal(await page.locator(".screen.active").getAttribute("id"),"grades");
   assert.deepEqual(errors,[]);
   console.log(`PASS: ${name}`);
  }finally{await context.close()}
 }finally{await browser.close()}
}
