import test from 'node:test';
import assert from 'node:assert/strict';
import { parseQuickEntry, normalizeToothOrScope, normalizeJawScope, generatePatientFileSummary, generateTreatmentPlanText, generateWhatsAppText } from '../quick-plan-core.js';
import { buildQuickPlanCostDraft } from '../netlify/functions/lib/quick-plan-cost-bridge.mjs';

const catalog = [
  { id: 'cleaning-gbt', name: 'تنظيف أسنان GBT', nameEn: 'GBT cleaning', aliases: ['GBT'], category: 'initial', afterPrice: 300 },
  { id: 'whitening-trays', name: 'قوالب تبييض', nameEn: 'Whitening trays', aliases: ['Trays'], category: 'prosthetic', afterPrice: 500 },
  { id: 'ceramic-crown', name: 'تاج سيراميك', nameEn: 'Ceramic crown', aliases: ['Crown'], category: 'prosthetic', afterPrice: 1500 }
];

test('whole-arch procedures accept a jaw scope instead of a tooth; per-tooth procedures never do', () => {
  assert.equal(normalizeToothOrScope('FULL', 'fdi', 'cleaning-gbt'), 'FULL');
  assert.equal(normalizeToothOrScope('علوي', 'fdi', 'whitening-trays'), 'UPPER');
  assert.equal(normalizeToothOrScope('lower', 'universal', 'cleaning-gbt'), 'LOWER');
  assert.equal(normalizeToothOrScope('16', 'fdi', 'cleaning-gbt'), '16');
  assert.equal(normalizeToothOrScope('FULL', 'fdi', 'ceramic-crown'), null);
  assert.equal(normalizeToothOrScope('', 'fdi', 'cleaning-gbt'), null);
  assert.equal(normalizeJawScope('molar'), null);
});

test('typed entry without a tooth resolves to full mouth only for whole-arch procedures', () => {
  const [gbt, trays, crown, toothed] = parseQuickEntry('GBT\nTrays upper\nCrown\nGBT 16', catalog, 'fdi');
  assert.deepEqual([gbt.toothNumber, gbt.procedureId, gbt.matchState], ['FULL', 'cleaning-gbt', 'exact']);
  assert.deepEqual([trays.toothNumber, trays.procedureId, trays.matchState], ['UPPER', 'whitening-trays', 'exact']);
  assert.deepEqual([crown.toothNumber, crown.matchState], [null, 'unmatched']);
  assert.deepEqual([toothed.toothNumber, toothed.procedureId], ['16', 'cleaning-gbt']);
});

test('a multi-word procedure name followed by an arch word still resolves to that arch', () => {
  const named = [{ id: 'cleaning-gbt', name: 'تنظيف أسنان GBT', nameEn: 'GBT Cleaning', aliases: [], category: 'initial' }];
  const [upper, full, arabic] = parseQuickEntry('GBT Cleaning upper\nGBT Cleaning full mouth\nتنظيف أسنان GBT الفك السفلي', named, 'fdi');
  assert.deepEqual([upper.toothNumber, upper.procedureId], ['UPPER', 'cleaning-gbt']);
  assert.deepEqual([full.toothNumber, full.procedureId], ['FULL', 'cleaning-gbt']);
  assert.deepEqual([arabic.toothNumber, arabic.procedureId], ['LOWER', 'cleaning-gbt']);
});

test('whole-arch entries cost one unit each and keep per-tooth counting unchanged', () => {
  const item = (toothNumber, procedureId) => ({ toothNumber, procedureId });
  const quickPlan = { id: 'a'.repeat(64), clinicId: 'clinic-1', patientMrn: '900001', numberingSystem: 'fdi', createdAt: Date.UTC(2026, 11, 10),
    items: [item('FULL', 'cleaning-gbt'), item('UPPER', 'whitening-trays'), item('LOWER', 'whitening-trays'), item('16', 'ceramic-crown'), item('26', 'ceramic-crown')] };
  const { plan } = buildQuickPlanCostDraft({ quickPlan, catalog, patientRecord: { fullName: 'مريض تجريبي' } });
  const lines = Object.fromEntries(plan.phases.flatMap(phase => phase.items).map(line => [line.code, line]));
  assert.deepEqual([lines['cleaning-gbt'].qty, lines['cleaning-gbt'].teeth], [1, []]);
  assert.deepEqual([lines['whitening-trays'].qty, lines['whitening-trays'].teeth], [2, []]);
  assert.deepEqual([lines['ceramic-crown'].qty, lines['ceramic-crown'].teeth], [2, ['16', '26']]);
});

test('documents name the arch instead of printing a fake tooth number', () => {
  const items = [
    { toothNumber: 'FULL', procedureId: 'cleaning-gbt', officialName: 'تنظيف أسنان GBT', officialNameEn: 'GBT cleaning', category: 'initial' },
    { toothNumber: '16', procedureId: 'ceramic-crown', officialName: 'تاج سيراميك', officialNameEn: 'Ceramic crown', category: 'prosthetic' }
  ];
  assert.match(generatePatientFileSummary(items, 'fdi', {}, 'ar'), /كامل الفم/);
  assert.match(generatePatientFileSummary(items, 'fdi', {}, 'ar'), /الأسنان 16 \(العدد 1\)/);
  assert.match(generateTreatmentPlanText(items, 'fdi'), /Full mouth — GBT cleaning/);
  assert.match(generateTreatmentPlanText(items, 'fdi'), /Tooth #16 — Ceramic crown/);
  assert.doesNotMatch(generateWhatsAppText(items, 'fdi'), /#FULL/);
});
