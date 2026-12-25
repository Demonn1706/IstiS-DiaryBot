import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import worker from "../src/index.js";
import { chelyabinskDateKey } from "../src/group-schedule.js";
const token = "test-token";
function signed(id) {
  const p = new URLSearchParams({auth_date:String(Math.floor(Date.now()/1000)),user:JSON.stringify({id})});
  const data = [...p].sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>k+"="+v).join("\n");
  const key = createHmac("sha256","WebAppData").update(token).digest();
  p.set("hash",createHmac("sha256",key).update(data).digest("hex"));
  return p.toString();
}
test("authenticated Mini App returns complete schedule; invalid signature cannot access it", async t=>{
  const today=chelyabinskDateKey();
  t.mock.method(globalThis,"fetch",async()=>Response.json({ schemaVersion:1,days:{[today]:{groups:{"220":[]},groupStatuses:{"220":"holiday"}}} }));
  const env = {TELEGRAM_BOT_TOKEN:token,DIARY_STATE:{idFromName:()=>1,get:()=>({fetch:async()=>Response.json({group:"220"})})}};
  const req = initData => new Request("https://test.local/api/miniapp/group-schedule",{method:"POST",body:JSON.stringify({initData})});
  const response = await worker.fetch(req(signed(123)),env);
  assert.equal(response.status,200);
  const result = await response.json();
  assert.equal(result.schedule.length,21);
  assert.equal(result.schedule.find(x=>x.date===today).status,"holiday");
  assert.equal((await worker.fetch(req("invalid"),env)).status,401);
});
