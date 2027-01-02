import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import vm from "node:vm";
import assert from "node:assert/strict";
import { MINI_APP_HTML } from "../src/miniapp.js";

const moduleFiles = ["src/index.js", "src/netcity.js", "src/miniapp.js", "src/push.js", "src/day-overview.js", "src/design-system.js"];
for (const file of moduleFiles) {
  const result = spawnSync(process.execPath, ["--check", file], { encoding: "utf8" });
  if (result.status !== 0) {
    process.stderr.write(result.stderr || result.stdout || `Syntax check failed: ${file}\n`);
    process.exit(result.status || 1);
  }
  console.log(`✓ JavaScript syntax: ${file}`);
}

for (const file of ["src/index.js", "src/miniapp.js"]) {
  const source = file === "src/miniapp.js" ? MINI_APP_HTML : readFileSync(file, "utf8");
  const scripts = [...source.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)];
  assert.ok(scripts.length > 0, `No embedded browser script found in ${file}`);
  scripts.forEach((match, index) => {
    new vm.Script(match[1], { filename: `${file}#inline-${index + 1}` });
  });
  console.log(`✓ Embedded browser scripts: ${file} (${scripts.length})`);
}

const miniapp=MINI_APP_HTML;
assert.match(miniapp,/function renderDayOverview\(\)/);
assert.match(miniapp,/const now=Date.now\(\),model=dayTools.overview\(effectiveSchedule\(\),personalTasks\(\),now\)/);
assert.match(miniapp,/setText\("scheduleCount","Пар: "\+model.lessonsTotal\)/);
console.log("✓ Mini App timetable initialization regression check");
