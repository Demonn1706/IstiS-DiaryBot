import test from "node:test";
import assert from "node:assert/strict";
import { GROUPS, buildGroupPicker, getGroup } from "../src/group-catalog.js";

test("official 2026/2027 group catalog contains all 52 groups", () => {
  assert.equal(GROUPS.length, 52);
  assert.equal(new Set(GROUPS.map(group => group.code)).size, 52);
  assert.equal(getGroup("220")?.specialty, "Туризм и гостеприимство");
  assert.equal(getGroup("462")?.course, 4);
  assert.equal(getGroup("999"), null);
});

test("group picker uses Telegram-safe callback data and pagination", () => {
  const first = buildGroupPicker("220", 0);
  assert.ok(first.reply_markup.inline_keyboard.length > 1);
  const buttons = first.reply_markup.inline_keyboard.flat();
  assert.ok(buttons.some(button => button.callback_data === "g|select|100"));
  assert.ok(buttons.every(button => button.callback_data.length <= 64));
  assert.ok(first.text.includes("Текущая группа: <b>220</b>"));
  for (let course = 1; course <= 4; course++) {
    const page = buildGroupPicker(null, course - 1);
    assert.ok(page.text.includes("Курс " + course));
  }
  const last = buildGroupPicker(null, 99);
  assert.ok(last.text.includes("Страница 4 из 4"));
});
