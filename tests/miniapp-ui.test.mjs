import test from "node:test";
import assert from "node:assert/strict";
import { MINI_APP_HTML } from "../src/miniapp.js";

test("quick access tiles keep all destinations, separate text and consistent SVGs",()=>{
  const cards=[...MINI_APP_HTML.matchAll(/<button type="button" class="quick-card" data-go="([^"]+)">([\s\S]*?)<\/button>/g)];
  assert.deepEqual(cards.map(x=>x[1]),["schedule","grades","tasks","ai","mail","calendar","notifications","profile"]);
  for(const [,destination,html] of cards){
    assert.match(html,/<svg class="ui-icon" viewBox="0 0 24 24"[^>]+aria-hidden="true"/);
    assert.match(html,/<span class="quick-copy"><span class="quick-title">[^<]+<\/span><span class="quick-sub">[^<]+<\/span><\/span>/);
    assert.ok(MINI_APP_HTML.includes('<section id="'+destination+'"'));
  }
});
test("bottom navigation retains all routes, accessible labels and safe-area handling",()=>{
  const tabs=[...MINI_APP_HTML.matchAll(/<button type="button" class="tab(?: active)?" data-tab="([^"]+)" aria-label="([^"]+)"[^>]*>([\s\S]*?)<\/button>/g)];
  assert.deepEqual(tabs.map(x=>x[1]),["home","calendar","grades","tasks","mail","notifications","profile"]);
  for(const [,route,label,html] of tabs){
    assert.ok(label.length>0);
    assert.match(html,/<svg class="ui-icon"/);
    assert.match(html,/class="tab-label/);
    assert.ok(MINI_APP_HTML.includes('<section id="'+route+'"'));
  }
  assert.match(MINI_APP_HTML,/aria-current="page"/);
  assert.match(MINI_APP_HTML,/--ui-bottom-safe:max\(env\(safe-area-inset-bottom/);
  assert.match(MINI_APP_HTML,/repeat\(7,minmax\(0,1fr\)\)/);
  assert.match(MINI_APP_HTML,/setAttribute\("aria-current","page"\)/);
});
