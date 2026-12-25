import test from "node:test";
import assert from "node:assert/strict";
import { DiaryState, isRecentDiaryEvent, filterRecentDiaryEvents } from "../src/netcity.js";

class MemoryStorage {
  constructor(seed = {}) { this.data = structuredClone(seed); }
  async get(key) { return structuredClone(this.data[key]); }
  async put(key, value) { this.data[key] = structuredClone(value); }
  async delete(key) { delete this.data[key]; }
  async transaction(callback) { return callback(this); }
}
function makeState(seed = {}) {
  const storage = new MemoryStorage(seed);
  return { api: new DiaryState({ storage }), storage };
}
async function request(api, path, method = "GET", body) {
  const response = await api.fetch(new Request("https://state.test" + path, {
    method,
    headers: body === undefined ? {} : { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body)
  }));
  return { status: response.status, data: await response.json() };
}

test("historical grades and dots are suppressed while recent events remain eligible", () => {
  const now = Date.parse("2026-12-07T12:00:00Z");
  assert.equal(isRecentDiaryEvent({ kind: "mark", item: { date: "2026-09-01" } }, now), false);
  assert.equal(isRecentDiaryEvent({ kind: "dot", item: { date: "2026-11-25" } }, now), false);
  assert.equal(isRecentDiaryEvent({ kind: "mark", item: { date: "2026-12-06" } }, now), true);
  assert.equal(isRecentDiaryEvent({ kind: "absence", item: { date: "2026-12-07" } }, now), true);
  assert.equal(isRecentDiaryEvent({ kind: "mark", item: {} }, now), false);
  assert.equal(isRecentDiaryEvent({ kind: "homework", item: {} }, now), true);
});

test("recent-event filter is safe as an Array.filter callback and suppresses old history", () => {
  const now = Date.parse("2026-12-07T12:00:00Z");
  const events = [
    { kind: "mark", item: { date: "2026-10-09" } },
    { kind: "dot", item: { date: "2026-11-27" } },
    { kind: "mark", item: { date: "2026-12-04" } },
    { kind: "mark", item: { date: "2026-12-07" } }
  ];
  const filtered = filterRecentDiaryEvents(events, now);
  assert.deepEqual(filtered.map(event => event.item.date), ["2026-12-04", "2026-12-07"]);
});

test("notification ledger deduplicates events and isolates users", async () => {
  const { api } = makeState();
  const post = await request(api, "/notifications?userId=101", "POST", {
    notifications: [
      { key: "mark-1", title: "Оценка", createdAt: 100 },
      { key: "mark-1", title: "Дубликат", createdAt: 101 },
      { key: "dot-1", title: "Точка", createdAt: 200 }
    ]
  });
  assert.equal(post.data.added, 2);
  assert.equal(post.data.unreadCount, 2);
  const duplicate = await request(api, "/notifications?userId=101", "POST", {
    notifications: [{ key: "mark-1", title: "Повтор" }]
  });
  assert.equal(duplicate.data.added, 0);
  const otherUser = await request(api, "/notifications?userId=202");
  assert.equal(otherUser.data.notifications.length, 0);
  const list = await request(api, "/notifications?userId=101");
  assert.equal(list.data.notifications[0].key, "dot-1");
  assert.equal(list.data.unreadCount, 2);
});

test("notification history is capped at 150 and read-all marks every item", async () => {
  const { api } = makeState();
  const notifications = Array.from({ length: 160 }, (_, i) => ({
    key: "event-" + i, title: "Event " + i, createdAt: i
  }));
  const post = await request(api, "/notifications?userId=7", "POST", { notifications });
  assert.equal(post.data.added, 100, "one request accepts at most 100 records");
  const second = await request(api, "/notifications?userId=7", "POST", {
    notifications: notifications.slice(100)
  });
  assert.equal(second.data.added, 60);
  const list = await request(api, "/notifications?userId=7");
  assert.equal(list.data.notifications.length, 150);
  const read = await request(api, "/notifications/read-all", "POST", { userId: "7" });
  assert.equal(read.data.unreadCount, 0);
  assert.equal(read.data.changed, 150);
  const after = await request(api, "/notifications?userId=7");
  assert.equal(after.data.unreadCount, 0);
});

test("diary notification ledger suppresses old events, deduplicates new events and supports retry release", async () => {
  const { api } = makeState();
  const baseline = await request(api, "/diary-notifications", "POST", {
    userId: "55", baselineKeys: ["mark|old-1", "absence|old-2"], keys: ["mark|old-1"]
  });
  assert.equal(baseline.data.initialized, true);
  assert.deepEqual(baseline.data.allowedKeys, []);
  const fresh = await request(api, "/diary-notifications", "POST", {
    userId: "55", keys: ["mark|new-1", "mark|new-1", "absence|new-2"]
  });
  assert.deepEqual(fresh.data.allowedKeys, ["mark|new-1", "absence|new-2"]);
  const duplicate = await request(api, "/diary-notifications", "POST", {
    userId: "55", keys: ["mark|new-1"]
  });
  assert.deepEqual(duplicate.data.allowedKeys, []);
  const released = await request(api, "/diary-notifications/release", "POST", {
    userId: "55", keys: ["mark|new-1"]
  });
  assert.equal(released.data.released, 1);
  const retry = await request(api, "/diary-notifications", "POST", {
    userId: "55", keys: ["mark|new-1"]
  });
  assert.deepEqual(retry.data.allowedKeys, ["mark|new-1"]);
  const isolated = await request(api, "/diary-notifications", "POST", {
    userId: "56", keys: ["mark|new-1"]
  });
  assert.deepEqual(isolated.data.allowedKeys, ["mark|new-1"]);
});

test("absence notification baseline suppresses historical absences", async () => {
  const { api } = makeState();
  const first = await request(api, "/absence-notifications", "POST", {
    userId: "55", baselineKeys: ["old-1", "old-2"], keys: ["old-2"]
  });
  assert.equal(first.data.initialized, true);
  assert.deepEqual(first.data.allowedKeys, []);
  const next = await request(api, "/absence-notifications", "POST", {
    userId: "55", keys: ["old-1", "new-1", "new-1"]
  });
  assert.equal(next.data.initialized, false);
  assert.deepEqual(next.data.allowedKeys, ["new-1"]);
});

test("mail draft validates state and supports save, load and delete", async () => {
  const { api } = makeState();
  assert.equal((await request(api, "/mail-draft?userId=9", "PUT", { step: "bad" })).status, 400);
  assert.equal((await request(api, "/mail-draft?userId=9", "PUT", { step: "subject", subject: "Тест" })).data.ok, true);
  assert.equal((await request(api, "/mail-draft?userId=9")).data.draft.subject, "Тест");
  assert.equal((await request(api, "/mail-draft?userId=9", "DELETE")).status, 200);
  assert.equal((await request(api, "/mail-draft?userId=9")).data.draft, null);
});

test("support ticket reuses an open ticket and permits a new one after close", async () => {
  const { api } = makeState();
  const first = await request(api, "/support", "POST", { action: "create", userId: "42", chatId: "42", text: "Не открывается почта" });
  assert.equal(first.data.created, true);
  const followup = await request(api, "/support", "POST", { action: "create", userId: "42", chatId: "42", text: "Добавлю подробности" });
  assert.equal(followup.data.created, false);
  assert.equal(followup.data.ticket.id, first.data.ticket.id);
  assert.equal(followup.data.ticket.messages.length, 2);
  await request(api, "/support", "POST", { action: "close", ticketId: first.data.ticket.id });
  const next = await request(api, "/support", "POST", { action: "create", userId: "42", chatId: "42", text: "Новая проблема" });
  assert.equal(next.data.created, true);
  assert.notEqual(next.data.ticket.id, first.data.ticket.id);
});

test("deleting an account clears all per-user private state", async () => {
  const seed = {
    users: { "77": { userId: "77", chatId: "77", username: "test", encryptedCredentials: { iv: "iv", data: "secret" }, active: true } },
    userSnapshots: { "77": { marks: [{ mark: "5" }] } },
    userPreferences: { "77": { subjects: ["Math"] } },
    userReminders: { "77": [{ id: "r1" }] },
    userNotifications: { "77": [{ key: "n1" }] },
    absenceNotificationStates: { "77": { initialized: true, keys: ["a1"] } },
    diaryNotificationStates: { "77": { initialized: true, keys: ["mark|m1"] } },
    mailDrafts: { "77": { step: "body", body: "private" } },
    aiHistories: { "77": [{ role: "user", content: "private" }] },
    connectCodes: { "code-1": { user: { userId: "77" }, expiresAt: Date.now() + 60000 } }
  };
  const { api } = makeState(seed);
  const deleted = await request(api, "/user?id=77", "DELETE");
  assert.equal(deleted.data.deleted, true);
  const user = await request(api, "/user?id=77");
  assert.equal(user.data.user.active, false);
  assert.equal(user.data.user.encryptedCredentials, undefined);
  for (const key of ["userSnapshots", "userPreferences", "userReminders", "userNotifications", "absenceNotificationStates", "diaryNotificationStates", "mailDrafts", "aiHistories"]) {
    assert.equal((await api.state.storage.get(key))["77"], undefined, key + " should be cleared");
  }
  assert.equal((await api.state.storage.get("connectCodes"))["code-1"], undefined);
});

test("invalid and expired diary connection codes cannot be completed", async () => {
  const { api } = makeState({
    connectCodes: { expired: { user: { userId: "1", chatId: "1" }, expiresAt: Date.now() - 1000 } }
  });
  assert.equal((await request(api, "/connect/complete", "POST", { code: "missing", encryptedCredentials: { iv: "i", data: "d" }, schoolId: 2 })).status, 401);
  assert.equal((await request(api, "/connect/complete", "POST", { code: "expired", encryptedCredentials: { iv: "i", data: "d" }, schoolId: 2 })).status, 401);
  assert.equal((await request(api, "/connect/complete", "POST", { code: "expired", encryptedCredentials: {}, schoolId: 2 })).status, 401);
});


test("group selection is stored per Telegram user and survives diary deletion", async () => {
  const { api } = makeState();
  const first = await request(api, "/group-selection?id=101", "PUT", { group: "220" });
  assert.equal(first.status, 200);
  assert.equal(first.data.group, "220");
  const second = await request(api, "/group-selection?id=202", "PUT", { group: "320" });
  assert.equal(second.data.group, "320");
  assert.equal((await request(api, "/group-selection?id=101")).data.group, "220");
  assert.equal((await request(api, "/group-selection?id=202")).data.group, "320");
  const invalid = await request(api, "/group-selection?id=303", "PUT", { group: "22x" });
  assert.equal(invalid.status, 400);
  await request(api, "/user?id=101", "DELETE");
  assert.equal((await request(api, "/group-selection?id=101")).data.group, "220");
});

test("partial Telegram failure acknowledges only sent batches, not failed or unclaimed events", async t => {
  const { sendDiaryNotifications } = await import("../src/netcity.js");
  const events = Array.from({length:20},(_,i)=>({kind:"mark",item:{key:String(i),subject:"Предмет ".repeat(35),date:"2026-12-25",mark:5}}));
  const {api} = makeState();
  const claim = await request(api,"/diary-notifications","POST",{userId:"student",baselineKeys:["old"],keys:events.map(x=>"mark|"+x.item.key)});
  const outstanding = new Set(claim.data.allowedKeys);
  let attempts=0, acknowledged=0;
  t.mock.method(globalThis,"fetch",async()=>Response.json({ok:++attempts===1}));
  await assert.rejects(sendDiaryNotifications({TELEGRAM_BOT_TOKEN:"test"},"student",events,batch=>{
    acknowledged+=batch.length;
    for(const ev of batch)outstanding.delete("mark|"+ev.item.key);
  }));
  assert.ok(acknowledged>0 && acknowledged<events.length);
  await request(api,"/diary-notifications/release","POST",{userId:"student",keys:[...outstanding]});
  const retry=await request(api,"/diary-notifications","POST",{userId:"student",keys:["old",...events.map(x=>"mark|"+x.item.key)]});
  assert.deepEqual(retry.data.allowedKeys,[...outstanding]);
});
