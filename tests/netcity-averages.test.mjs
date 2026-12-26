import test from 'node:test';
import assert from 'node:assert/strict';
import { parseJournal } from '../src/netcity.js';
import { buildSnapshotGradeAnalytics } from '../src/grade-stats.js';

// Synthetic fixture following the documented StudentTotal report layout:
// https://sgo.cit73.ru/help/school_reports_studenttotal.htm
const start = new Date(2026, 8, 1), end = new Date(2026, 8, 30);
const report = (head, cells) => `<table class="table-print"><tr><th rowspan="2">Предмет</th><th colspan="2">Сентябрь</th>${head}</tr><tr><th>2</th><th>3</th></tr>${cells}</table>`;
const row = (name, a, b, summary) => `<tr><td class="subject">${name}</td><td>${a}</td><td>${b}</td>${summary}</tr>`;

test('documented report average is preserved, rather than recalculated from marks or dots', () => {
  const html = report('<th rowspan="2">Средн.<br>оценка<br>1 четверть</th><th rowspan="2">Итог.оценка</th>', row('История','5','.', '<td>3,75</td><td>4</td>') + row('Экономика','.', '', '<td>2</td><td>—</td>'));
  const snap = parseJournal(html,start,end);
  assert.deepEqual(snap.marks.map(x=>x.mark), ['5']);
  assert.equal(snap.dots.length,2);
  assert.equal(snap.marks[0].key,'История|2026-09-02|5');
  const analytics = buildSnapshotGradeAnalytics(snap);
  assert.equal(analytics.average,5);
  assert.equal(analytics.averageKind,'arithmetic');
  assert.equal(analytics.dotCount,2);
  assert.equal(analytics.subjects[0].average,3.75);
  assert.equal(analytics.subjects[0].averageKind,'configured');
  assert.equal(analytics.subjects[0].dots,1);
  assert.match(analytics.subjects[0].portalAverages[0].label,/1 четверть/);
  assert.equal(analytics.subjects[1].average,2);
  assert.equal(analytics.subjects[1].count,0);
});

test('multiple periods and explicit weighting remain separate; final marks are not averages', () => {
  const html = report('<th rowspan="2">Средневзвешенный балл 1 семестр</th><th rowspan="2">Средний балл 2 семестр</th><th rowspan="2">Итоговая оценка</th>',row('История','4','.', '<td>3.25</td><td>4,75</td><td>5</td>'));
  const [subject] = buildSnapshotGradeAnalytics(parseJournal(html,start,end)).subjects;
  assert.equal(subject.average,null);
  assert.equal(subject.averageKind,'multiple-periods');
  assert.deepEqual(subject.portalAverages.map(x=>[x.kind,x.value]),[['weighted',3.25],['configured',4.75]]);
});

test('missing or unavailable report results and older snapshots cannot invent a weighted score', () => {
  const snap = parseJournal(report('<th rowspan="2">Средняя оценка</th>',row('История','5','.', '<td>—</td>')),start,end);
  assert.equal(buildSnapshotGradeAnalytics(snap).subjects[0].average,null);
  const legacy = buildSnapshotGradeAnalytics({marks:[{subject:'История',mark:'5'}],dots:[{subject:'История'},{subject:'Долг'}]});
  assert.equal(legacy.subjects.find(x=>x.subject==='История').ordinaryAverage,5);
  assert.ok(legacy.subjects.every(x=>x.averageKind==='unavailable' && x.average===null));
});
