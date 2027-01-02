import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { MINI_APP_HTML } from "../src/miniapp.js";
import { editionPage } from "../src/edition-ui.js";
import { seasonalMiniApp } from "../src/new-year.js";

function launchFixture(reduced = false) {
  const scripts=[...MINI_APP_HTML.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  const bootstrap=scripts.find(([,source])=>source.includes('getElementById("launchIntro")'))?.[1];
  assert.ok(bootstrap);
  const element=()=>({inert:false,hidden:false,textContent:"",classList:new Set(),listeners:new Map(),addEventListener(n,fn){this.listeners.set(n,fn)}});
  const intro=element(),status=element(),skip=element(),main=element(),nav=element(),body=element();
  for(const el of [intro,status,skip,main,nav,body])el.classList.remove=el.classList.delete.bind(el.classList);
  const ids={launchIntro:intro,introStatus:status,introSkip:skip},listeners=new Map(),timers=new Map();
  let now=0,id=0;
  const tick=ms=>{const end=now+ms;while(true){const next=[...timers].filter(([,item])=>item.at<=end).sort((a,b)=>a[1].at-b[1].at)[0];if(!next)break;const [key,item]=next;timers.delete(key);now=item.at;item.fn()}now=end};
  const emit=(name,detail)=>{const entry=listeners.get(name);if(!entry)return;if(entry.once)listeners.delete(name);entry.fn({detail})};
  vm.runInNewContext(bootstrap,{
    document:{body,getElementById:id=>ids[id],querySelectorAll:()=>[main,nav]},
    window:{addEventListener:(name,fn,opts)=>listeners.set(name,{fn,once:opts?.once})},
    matchMedia:()=>({matches:reduced}),Date:{now:()=>now},
    setTimeout:(fn,delay)=>{timers.set(++id,{fn,at:now+delay});return id},clearTimeout:id=>timers.delete(id)
  });
  return {intro,status,skip,main,nav,body,tick,emit};
}

test("launch intro tracks real stages and unlocks navigation on completion",()=>{
  const u=launchFixture();
  assert.equal(u.main.inert,true);assert.equal(u.nav.inert,true);
  u.emit("istis-launch-stage","Получаем данные дневника…");assert.equal(u.status.textContent,"Получаем данные дневника…");
  u.tick(100);u.emit("istis-launch-stage","Загружаем расписание…");assert.match(u.status.textContent,/расписание/);
  u.emit("istis-launch-finished");u.tick(319);assert.equal(u.main.inert,true);
  u.tick(1);assert.equal(u.main.inert,false);assert.equal(u.nav.inert,false);assert.ok(u.intro.classList.has("is-leaving"));
  u.tick(300);assert.equal(u.intro.hidden,true);
});
test("skip and watchdog always release the page, even if the request never finishes",()=>{
  for(const skip of [true,false]){
    const u=launchFixture();if(skip)u.skip.listeners.get("click")();else u.tick(5000);
    assert.equal(u.main.inert,false);assert.equal(u.nav.inert,false);assert.equal(u.body.classList.has("intro-active"),false);
    u.tick(300);assert.equal(u.intro.hidden,true);u.emit("istis-launch-finished");u.tick(10000);assert.equal(u.intro.hidden,true);
  }
});
test("reduce motion removes the minimum display time and transition delay",()=>{
  const u=launchFixture(true);u.emit("istis-launch-finished");u.tick(0);
  assert.equal(u.intro.hidden,true);assert.equal(u.nav.inert,false);
});
test("all startup outcomes close the overlay, and seasonal layers retain the intro",()=>{
  assert.match(MINI_APP_HTML,/load\(true\)\.finally\(\(\)=>window\.dispatchEvent\(new Event\("istis-launch-finished"\)\)\)/);
  for(const html of [MINI_APP_HTML,editionPage(MINI_APP_HTML),editionPage(seasonalMiniApp(MINI_APP_HTML,"2027-01-02"))]){
    assert.equal([...html.matchAll(/id="launchIntro"/g)].length,1);
    assert.match(html,/prefers-reduced-motion:reduce/);
    assert.ok(html.indexOf('getElementById("launchIntro")')<html.indexOf('src="https://telegram.org/js/telegram-web-app.js"'));
    for(const [,script] of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(script);
  }
});
