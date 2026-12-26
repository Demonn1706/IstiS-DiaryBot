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

// Full saved snapshot, independent of the capped list sent to the browser.
export function buildGradeAnalytics(marks = []) {
  const valid = marks.map(item => ({ ...item, value: Number(String(item?.mark ?? "").trim().replace(",", ".")) }))
    .filter(item => Number.isFinite(item.value) && item.value >= 1 && item.value <= 5);
  const average = values => values.length ? values.reduce((a,b) => a+b, 0) / values.length : null;
  const months = new Map(), distribution = {1:0,2:0,3:0,4:0,5:0};
  for (const item of valid) {
    if (Number.isInteger(item.value)) distribution[item.value]++;
    const month = String(item.date ?? "").match(/^([0-9]{4}-[0-9]{2})-[0-9]{2}$/)?.[1];
    if (month) { if (!months.has(month)) months.set(month, []); months.get(month).push(item.value); }
  }
  return { count: valid.length, average: average(valid.map(x => x.value)), subjects: getSubjectGradeStats(marks),
    monthly: [...months].sort(([a],[b]) => a.localeCompare(b)).slice(-6).map(([month, values]) => ({month, average: average(values), count: values.length})), distribution };
}

// Older snapshots have no portal averages; never present arithmetic as the
// weighted score. Each returned period stays separate (no average of averages).
export function buildSnapshotGradeAnalytics(snapshot = {}) {
  const ordinary = buildGradeAnalytics(snapshot.marks ?? []);
  const subjects = new Map(ordinary.subjects.map(row => [row.subject, {
    subject: row.subject, average: null, count: row.count, ordinaryAverage: row.average,
    dots: 0, portalAverages: []
  }]));
  const ensure = subject => {
    if (!subjects.has(subject)) subjects.set(subject, { subject, average: null, count: 0, ordinaryAverage: null, dots: 0, portalAverages: [] });
    return subjects.get(subject);
  };
  for (const dot of snapshot.dots ?? []) ensure(String(dot.subject ?? "").trim() || "Без предмета").dots++;
  for (const entry of snapshot.portalAverages ?? []) {
    if (!entry?.subject || !Array.isArray(entry.values)) continue;
    const row = ensure(entry.subject);
    for (const item of entry.values) {
      if (typeof item.value !== "number" || !Number.isFinite(item.value) || item.value < 1 || item.value > 5 || !["weighted", "configured", "arithmetic"].includes(item.kind)) continue;
      row.portalAverages.push({ label: String(item.label ?? "Средняя оценка"), kind: item.kind, value: item.value });
    }
  }
  for (const row of subjects.values()) {
    if (row.portalAverages.length === 1) row.average = row.portalAverages[0].value;
    row.averageKind = row.portalAverages.length === 1 ? row.portalAverages[0].kind : row.portalAverages.length ? "multiple-periods" : "unavailable";
  }
  return { ...ordinary, averageKind: "arithmetic", dotCount: (snapshot.dots ?? []).length,
    subjects: [...subjects.values()].sort((a,b) => (b.average ?? -1) - (a.average ?? -1) || a.subject.localeCompare(b.subject,"ru")),
    range: snapshot.range ?? null };
}
