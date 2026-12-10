import test from "node:test";
import assert from "node:assert/strict";
import { buildGroupScheduleScreen, chelyabinskDateKey } from "../src/group-schedule.js";

const now = Date.parse("2026-12-10T07:00:00Z");
const data = {
  schemaVersion: 1,
  generatedAt: "2026-12-10T06:00:00Z",
  days: {
    "2026-12-10": {
      groups: {
        "220": [
          { number: 1, subject: "История туризма", room: "219", startTime: "08:30", endTime: "09:15" },
          { number: 2, subject: "География", room: "105", startTime: "09:20", endTime: "10:05" }
        ]
      }
    },
    "2026-12-11": { groups: { "220": [{ number: 3, subject: "Практика", room: null, startTime: "10:25", endTime: "11:10" }] } }
  }
};

test("Chelyabinsk date uses UTC+5", () => {
  assert.equal(chelyabinskDateKey(Date.parse("2026-12-09T22:30:00Z")), "2026-12-10");
});

test("group schedule renders only the selected group's lessons", () => {
  const screen = buildGroupScheduleScreen(data, "220", "today", now);
  assert.match(screen.text, /РАСПИСАНИЕ МпК-220/);
  assert.match(screen.text, /История туризма/);
  assert.match(screen.text, /ауд\. 219/);
  assert.doesNotMatch(screen.text, /Группа 320/);
});

test("week view includes available dates within the next seven days", () => {
  const screen = buildGroupScheduleScreen(data, "220", "week", now);
  assert.match(screen.text, /История туризма/);
  assert.match(screen.text, /Практика/);
});

test("missing group is directed to group selection", () => {
  const screen = buildGroupScheduleScreen(data, null, "today", now);
  assert.match(screen.text, /выбери свою учебную группу/i);
  assert.equal(screen.reply_markup.inline_keyboard[0][0].callback_data, "m|group");
});

test("missing official daily file is reported without inventing lessons", () => {
  const screen = buildGroupScheduleScreen({ schemaVersion: 1, days: {} }, "220", "today", now);
  assert.match(screen.text, /официальный ежедневный документ/i);
  assert.doesNotMatch(screen.text, /08:30/);
});
