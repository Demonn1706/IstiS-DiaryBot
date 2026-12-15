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
