import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { MINI_APP_HTML } from "../src/miniapp.js";
import { chelyabinskDateKey } from "../src/group-schedule.js";
import { newYearGreeting, seasonalMiniApp } from "../src/new-year.js";

test("New Year follows the college break and Chelyabinsk midnight", () => {
  const local = iso => chelyabinskDateKey(Date.parse(iso));
  for (const date of ["2026-12-27", "2027-01-11", "2027-12-31"]) {
    assert.equal(newYearGreeting(date), "");
    assert.equal(seasonalMiniApp(MINI_APP_HTML, date), MINI_APP_HTML);
  }
  assert.equal(newYearGreeting("2026-12-28"), "С наступающим!");
  assert.equal(newYearGreeting(local("2026-12-31T18:59:59Z")), "С наступающим!");
  assert.equal(newYearGreeting(local("2026-12-31T19:00:00Z")), "С Новым годом!");
  assert.equal(newYearGreeting("2027-01-10"), "С Новым годом!");
});

test("Mini App adds one switch and one snow layer without replacing the schedule", () => {
  const html = seasonalMiniApp(MINI_APP_HTML, "2027-01-01");
  for (const id of ["snowToggle", "snowfall", "refreshBtn", "nextTitle", "nextMeta"]) {
    assert.equal(html.split('id="' + id + '"').length, 2, id);
  }
  assert.ok(html.includes('class="winter-scene"'));
  assert.ok(html.includes('data-resume="11 января"'));
  assert.ok(html.includes("С Новым годом!"));
  for (const script of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) new vm.Script(script[1]);
});
