import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import vm from "node:vm";
import assert from "node:assert/strict";

const moduleFiles = ["src/index.js", "src/netcity.js", "src/miniapp.js", "src/push.js"];
for (const file of moduleFiles) {
  const result = spawnSync(process.execPath, ["--check", file], { encoding: "utf8" });
  if (result.status !== 0) {
    process.stderr.write(result.stderr || result.stdout || `Syntax check failed: ${file}\n`);
    process.exit(result.status || 1);
  }
  console.log(`✓ JavaScript syntax: ${file}`);
}

for (const file of ["src/index.js", "src/miniapp.js"]) {
  const source = readFileSync(file, "utf8");
  const scripts = [...source.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)];
  assert.ok(scripts.length > 0, `No embedded browser script found in ${file}`);
  scripts.forEach((match, index) => {
    new vm.Script(match[1], { filename: `${file}#inline-${index + 1}` });
  });
  console.log(`✓ Embedded browser scripts: ${file} (${scripts.length})`);
}

const miniapp = readFileSync("src/miniapp.js", "utf8");
const renderStart = miniapp.indexOf("function render(){");
assert.notEqual(renderStart, -1, "Mini App render() function is missing");
const lessonsDeclaration = miniapp.indexOf("const lessons=[]", renderStart);
const scheduleCount = miniapp.indexOf('$("scheduleCount")', renderStart);
assert.ok(lessonsDeclaration >= 0 && scheduleCount >= 0 && lessonsDeclaration < scheduleCount,
  "Regression: lessons must be initialized before scheduleCount reads lessons.length");
console.log("✓ Mini App timetable initialization regression check");
