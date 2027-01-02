import test from "node:test";
import assert from "node:assert/strict";
import { MINI_APP_HTML } from "../src/miniapp.js";
import { HORIZON_CSS } from "../src/design-system.js";
import { seasonalMiniApp } from "../src/new-year.js";
import { editionPage } from "../src/edition-ui.js";

test("Horizon places frequently used actions before detailed analytics",()=>{
 const home=MINI_APP_HTML.slice(MINI_APP_HTML.indexOf('<section id="home"'),MINI_APP_HTML.indexOf('<section id="calendar"'));
 for(const id of ["average","dots","absences","scheduleCount","taskCount","homeLessons","homeTasks","subjectStats","gradeTrend","gradeDistribution"]){
  assert.equal(home.split(`id="${id}"`).length,2,id);
 }
 assert.ok(home.indexOf('class="quick"')<home.indexOf('id="subjectStats"'));
 assert.ok(home.indexOf('id="homeLessons"')<home.indexOf('id="subjectStats"'));
 assert.ok(home.indexOf('id="homeTasks"')<home.indexOf('id="subjectStats"'));
 assert.match(home,/id="scheduleCount" data-go="schedule"/);
 assert.match(home,/id="taskCount" data-go="tasks"/);
 assert.match(MINI_APP_HTML,/id="avatar" data-go="profile"/);
 assert.match(home,/id="guestSchedule" data-go="schedule" hidden/);
 assert.match(home,/id="guestConnect" hidden/);
});
test("theme is integrated with intro and both ordinary and seasonal UI",()=>{
 assert.ok(MINI_APP_HTML.includes(HORIZON_CSS));
 assert.match(HORIZON_CSS,/--accent:#8debd9/);
 assert.match(HORIZON_CSS,/\.hero-foot \[hidden\]\{display:none!important\}/);
 assert.match(MINI_APP_HTML,/id="launchIntro"/);
 const winter=editionPage(seasonalMiniApp(MINI_APP_HTML,"2027-01-02"));
 assert.ok(winter.includes(HORIZON_CSS));
 for(const id of ["snowToggle","snowfall","winterStyle","edModal","launchIntro","avatar","guestSchedule","guestConnect"])assert.equal(winter.split(`id="${id}"`).length,2,id);
 assert.match(winter,/<div class="sub">С Новым годом!<\/div>/);
});
