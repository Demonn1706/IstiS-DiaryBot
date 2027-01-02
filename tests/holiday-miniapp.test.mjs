import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import vm from "node:vm";
import worker from "../src/index.js";
import { createDayTools } from "../src/day-overview.js";
import { MINI_APP_HTML } from "../src/miniapp.js";

test("authenticated Mini App calendar includes holiday and unknown days with no fabricated lessons", async t => {
  const now = Date.parse("2026-12-26T06:00:00Z");
  t.mock.method(Date, "now", () => now);
  const token = "test-token";
  const params = new URLSearchParams({ auth_date: String(now / 1000), user: JSON.stringify({id: 42}) });
  const secret = createHmac("sha256", "WebAppData").update(token).digest();
  const checkString = [...params.entries()].sort(([a],[b]) => a.localeCompare(b)).map(([k,v])=>k+"="+v).join("\n");
  params.set("hash", createHmac("sha256", secret).update(checkString).digest("hex"));
  t.mock.method(globalThis, "fetch", async () => Response.json({
    schemaVersion: 1, generatedAt: "2026-12-25T13:39:26Z", days: {
      "2027-01-11": { groups: { "220": [{ subject: "Туризм", number: 1, startTime: "08:30", endTime: "09:15" }] } }
    }
  }));
  const env = {
    TELEGRAM_BOT_TOKEN: token,
    DIARY_STATE: { idFromName: x => x, get: () => ({ fetch: async () => Response.json({group:"220"}) }) }
  };
  const makeRequest = initData => new Request("https://worker.test/api/miniapp/group-schedule", {
    method:"POST", headers:{"content-type":"application/json"}, body:JSON.stringify({initData})
  });
  const r = await worker.fetch(makeRequest(params.toString()), env);
  assert.equal(r.status, 200);
  const result = await r.json();
  assert.equal(result.selectedGroup.code, "220");
  assert.equal(result.schedule.length, 21);
  assert.equal(result.schedule.filter(d => d.status==="holiday").length, 14);
  assert.equal(result.schedule.find(d => d.date==="2026-12-27").status,"unknown");
  assert.equal(result.schedule.find(d => d.date==="2027-01-11").lessons[0].subject,"Туризм");
  assert.ok(result.schedule.filter(d=>d.status==="holiday").every(d=>d.lessons.length===0));
  assert.equal((await worker.fetch(makeRequest(""), env)).status,401);

  // Execute the actual embedded renderer with a lightweight DOM fixture.
  const start = MINI_APP_HTML.indexOf("function renderSchedule(){");
  const end = MINI_APP_HTML.indexOf("renderSchedule.initialized=false;", start);
  assert.ok(start >= 0 && end > start);
  const elements = new Map();
  const context = vm.createContext({
    selectedScheduleGroup: result.selectedGroup,
    groupScheduleDays: result.schedule,
    effectiveSchedule: () => result.schedule,
    dayTools: createDayTools(),
    scheduleWeekIndex: 0,
    data: {},
    $: key => { if(!elements.has(key)) elements.set(key,{style:{}}); return elements.get(key); },
    localDateKey: () => "2026-12-26",
    dateLabel: x => x,
    esc: x => String(x)
  });
  vm.runInContext(MINI_APP_HTML.slice(start,end)+"\nrenderSchedule();", context);
  assert.match(elements.get("scheduleList").innerHTML,/Расписание ещё не подтверждено/);
  assert.doesNotMatch(elements.get("scheduleList").innerHTML,/Свободный день/);
  vm.runInContext("scheduleWeekIndex=1;renderSchedule();",context);
  assert.equal(elements.get("scheduleWeekCount").textContent,"❄️ Зимние каникулы");
  assert.equal((elements.get("scheduleList").innerHTML.match(/is-holiday/g)||[]).length,7);
  assert.doesNotMatch(elements.get("scheduleList").innerHTML,/учебный день|Свободный день/);
  vm.runInContext("scheduleWeekIndex=2;renderSchedule();",context);
  assert.equal((elements.get("scheduleList").innerHTML.match(/is-holiday/g)||[]).length,7);
  vm.runInContext("scheduleWeekIndex=3;renderSchedule();",context);
  assert.match(elements.get("scheduleList").innerHTML,/Туризм/);
  assert.match(elements.get("scheduleWeekCount").textContent,/1 учебный день/);
});
