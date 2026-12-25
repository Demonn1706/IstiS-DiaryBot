import { createRequire } from "node:module";
import assert from "node:assert/strict";
import { MINI_APP_HTML } from "../src/miniapp.js";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const launch = () => chromium.launch({
  headless: true,
  ...(process.env.UI_BROWSER_PATH ? { executablePath: process.env.UI_BROWSER_PATH, args: ["--no-sandbox","--disable-dev-shm-usage","--single-process"] } : {})
});
const fixture = { ok:true, user:{id:"test",firstName:"Студент",monitoringActive:true},snapshot:{marks:[{subject:"Историко-культурное наследие региона",mark:5,date:"2026-12-25"}],dots:[],absences:[],assignments:[],schedule:[]} };
const destinations = ["schedule","grades","tasks","ai","mail","calendar","notifications","profile"];
const tabs = ["home","calendar","grades","tasks","mail","notifications","profile"];
for(const width of [320,375,390,430,768]){
  const browser=await launch();
  try {
    const context=await browser.newContext({viewport:{width,height:844},isMobile:width<600,hasTouch:true,deviceScaleFactor:1});
    const page=await context.newPage();
    const errors=[];
    page.on("pageerror",error=>errors.push(String(error)));
    await page.route("**/*",async route=>{
      const target=new URL(route.request().url());
      if(target.hostname==="telegram.org")return route.fulfill({contentType:"application/javascript",body:'window.Telegram={WebApp:{initData:"fixture",ready(){},expand(){},setHeaderColor(){},setBackgroundColor(){},HapticFeedback:{selectionChanged(){}}}};'});
      if(target.hostname!=="istis.fixture")return route.abort();
      if(target.pathname==="/")return route.fulfill({contentType:"text/html; charset=utf-8",body:MINI_APP_HTML});
      let body={ok:true,messages:[],notifications:[],settings:{},preferences:{},items:[],total:0};
      if(target.pathname==="/api/miniapp/data")body=fixture;
      if(target.pathname==="/api/miniapp/group-schedule")body={ok:true,groups:[],selectedGroup:null,schedule:[]};
      return route.fulfill({contentType:"application/json",body:JSON.stringify(body)});
    });
    await page.goto("https://istis.fixture/");
    await page.waitForFunction(()=>document.querySelector("#profileName").textContent==="Студент");
    // Simulate the home-indicator inset without making assumptions about Telegram's host.
    await page.evaluate(()=>document.documentElement.style.setProperty("--tg-safe-area-inset-bottom","34px"));
    await page.locator(".quick").scrollIntoViewIfNeeded();
    const geometry=await page.evaluate(()=>{
      const rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom}};
      const textRect=e=>{const r=document.createRange();r.selectNodeContents(e);return rect(r)};
      return {
        vw:innerWidth,scroll:document.documentElement.scrollWidth,
        quick:[...document.querySelectorAll(".quick-card")].map(e=>({card:rect(e), title:rect(e.querySelector(".quick-title")),sub:rect(e.querySelector(".quick-sub")),titleText:textRect(e.querySelector(".quick-title")),subText:textRect(e.querySelector(".quick-sub")),icon:rect(e.querySelector("svg"))})),
        nav:[...document.querySelectorAll(".tab")].map(e=>{const label=[...e.querySelectorAll(".tab-label")].find(x=>getComputedStyle(x).display!=="none");return {button:rect(e),label:textRect(label),icon:rect(e.querySelector("svg"))}}),
        tabs:rect(document.querySelector(".tabs"))
      };
    });
    assert.ok(geometry.scroll<=geometry.vw+1,`horizontal scroll at ${width}: ${geometry.scroll}`);
    assert.equal(geometry.quick.length,8);
    assert.equal(geometry.nav.length,7);
    for(const tile of geometry.quick){
      assert.ok(Math.abs(tile.card.h-geometry.quick[0].card.h)<2,`unequal cards ${width}`);
      assert.ok(tile.icon.bottom<=tile.title.y && tile.title.bottom<=tile.sub.y,`stack overlaps ${width}`);
      for(const t of [tile.titleText,tile.subText])assert.ok(t.x>=tile.card.x-1&&t.right<=tile.card.right+1&&t.bottom<=tile.card.bottom+1,`clipped card text ${width}`);
    }
    for(const item of geometry.nav){
      assert.ok(item.button.h>=44&&item.button.w>=44,`small touch target ${width}: ${item.button.w}`);
      assert.ok(item.label.x>=item.button.x-1&&item.label.right<=item.button.right+1,`clipped nav text ${width}`);
      assert.ok(item.icon.bottom<=item.label.y+1,`overlapping nav ${width}`);
    }
    assert.ok(geometry.tabs.h>=88,`safe-area missing ${width}`);
    if(process.env.UI_SCREENSHOT_DIR&&width===390){
      await page.locator(".quick").evaluate(el=>el.scrollIntoView({block:"start"}));
      await page.screenshot({path:process.env.UI_SCREENSHOT_DIR+"/miniapp-390.png"});
    }
    for(const dest of destinations){
      await page.locator(`.quick-card[data-go="${dest}"]`).click();
      assert.equal(await page.locator(".screen.active").getAttribute("id"),dest);
      await page.locator('.tab[data-tab="home"]').click();
    }
    for(const dest of tabs){
      await page.locator(`.tab[data-tab="${dest}"]`).click();
      assert.equal(await page.locator(".screen.active").getAttribute("id"),dest);
      assert.equal(await page.locator('.tab[aria-current="page"]').getAttribute("data-tab"),dest);
    }
    assert.deepEqual(errors,[]);
    console.log(`PASS: ${width}px, eight equal access tiles, seven accessible tabs, all destinations clickable`);
    await context.close();
  }finally{await browser.close()}
}
