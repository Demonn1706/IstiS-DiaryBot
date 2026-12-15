export function getSubjectGradeStats(marks = []) {
  const totals = new Map();
  for (const item of marks) {
    const subject = String(item?.subject ?? "").trim() || "Без предмета";
    const value = Number(String(item?.mark ?? "").trim().replace(",", "."));
    if (!Number.isFinite(value) || value < 1 || value > 5) continue;
    const total = totals.get(subject) ?? { sum: 0, count: 0 };
    total.sum += value;
    total.count++;
    totals.set(subject, total);
  }
  return [...totals.entries()]
    .map(([subject, total]) => ({ subject, average: total.sum / total.count, count: total.count }))
    .sort((a, b) => b.average - a.average || a.subject.localeCompare(b.subject, "ru"));
}
