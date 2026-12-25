import test from "node:test";
import assert from "node:assert/strict";
import { getSubjectGradeStats } from "../src/grade-stats.js";

test("calculates an independent average and count for every subject", () => {
  const result = getSubjectGradeStats([
    { subject: "История", mark: "5" },
    { subject: "История", mark: "4" },
    { subject: "География", mark: "3" },
    { subject: "География", mark: "5" }
  ]);
  assert.deepEqual(result, [
    { subject: "История", average: 4.5, count: 2 },
    { subject: "География", average: 4, count: 2 }
  ]);
});

test("accepts comma decimals and ignores dots, attendance codes and invalid grades", () => {
  const result = getSubjectGradeStats([
    { subject: "Математика", mark: "4,5" },
    { subject: "Математика", mark: "5" },
    { subject: "Физкультура", mark: "." },
    { subject: "Физкультура", mark: "Н" },
    { subject: "Физкультура", mark: "0" },
    { subject: "Физкультура", mark: "6" },
    { subject: "Физкультура", mark: "не оценено" }
  ]);
  assert.deepEqual(result, [
    { subject: "Математика", average: 4.75, count: 2 }
  ]);
});

test("uses a safe fallback label and stable Russian alphabetical tie-break", () => {
  const result = getSubjectGradeStats([
    { subject: "", mark: 4 },
    { subject: "Биология", mark: 4 },
    { subject: "Астрономия", mark: 4 }
  ]);
  assert.deepEqual(result.map(item => item.subject), ["Астрономия", "Без предмета", "Биология"]);
});

test("returns an empty list when there are no numeric grades", () => {
  assert.deepEqual(getSubjectGradeStats([{ subject: "История", mark: "." }]), []);
});

test("analytics includes all saved grades, not just the latest 100", async () => {
  const { buildGradeAnalytics } = await import("../src/grade-stats.js");
  const grades = Array.from({length: 120}, (_, i) => ({ subject: "История", date: "2026-12-01", mark: i < 20 ? "2" : "5" }));
  const result = buildGradeAnalytics([...grades, {mark: "."}, {mark: "6"}]);
  assert.equal(result.count,120);
  assert.equal(result.average,4.5);
  assert.equal(result.subjects[0].count,120);
  assert.equal(result.monthly[0].average,4.5);
  assert.equal(result.distribution[2],20);
});
