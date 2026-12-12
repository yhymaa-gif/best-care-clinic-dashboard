import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const read = file => readFile(new URL(file, root), 'utf8');

test('approving a completion shows a review screen before saving', async () => {
  const [script, css] = await Promise.all([read('dashboard.js'), read('dashboard.css')]);
  const body = script.slice(script.indexOf('async function confirmPatientCompletion('));
  const review = body.indexOf('const reviewed=await reviewCompletionChoices(');
  const save = body.indexOf('mutate(()=>{');
  assert.ok(review > 0 && review < save, 'review runs before any change is saved');
  assert.match(body, /p=patientById\(pendingCompletionId\);if\(!p\)return;/, 're-reads the patient after the review');
  assert.match(script, /'تأكيد الإجراءات المختارة'/);
  assert.match(script, /'صحيح — اعتماد وحفظ'/);
  assert.match(script, /'رجوع للتعديل'/);
  assert.match(script, /'Confirm the selected procedures'/);
  assert.ok(script.includes("function completionReviewProceduresMarkup(procedures)"));
  assert.match(script, /role="dialog" aria-modal="true"/);
  assert.match(css, /\.completion-review-actions button\{[^}]*min-height:46px/);
  assert.match(css, /html\[data-theme="dark"\] \.completion-review-card/);
});

test('review rows list exactly what was chosen', async () => {
  const script = await read('dashboard.js');
  const code = script.slice(script.indexOf('function completionReviewRows('), script.indexOf('function reviewCompletionChoices('));
  const context = vm.createContext({ lang: 'ar', VIEW_MODE: 'admin', authUser: null });
  vm.runInContext(code, context);
  const rows = context.completionReviewRows({
    paymentRequired: true, noPaymentRequired: false,
    selection: { items: [{ name: 'إجراء أ', quantity: 2, free: false }, { name: 'إجراء ب', quantity: 1, free: true }], discount: 'خصم 10%' },
    autoPaymentPlan: true, manualPlanDraft: false, planNeeded: false, createPrescription: true, createLabOrder: false, openRecommendation: false
  });
  assert.equal(rows[0].title, 'أمر دفع للإدارة (2 إجراء)');
  assert.deepEqual([...rows[0].items], ['إجراء أ ×2', 'إجراء ب — مجاني']);
  assert.equal(rows[0].note, 'الخصم: خصم 10%');
  assert.deepEqual(JSON.parse(JSON.stringify(rows[0].procedures.map(({ name, quantity, free }) => ({ name, quantity, free })))), [{ name: 'إجراء أ', quantity: 2, free: false }, { name: 'إجراء ب', quantity: 1, free: true }]);
  assert.deepEqual([...rows.map(row => row.title).slice(1)], ['تُنشأ خطة علاجية من أمر الدفع', 'فتح وصفة طبية']);
  const none = context.completionReviewRows({ paymentRequired: false, noPaymentRequired: false, selection: { items: [] }, planNeeded: true });
  assert.equal(none[0].tone, 'warning');
  assert.equal(none[1].title, 'المريض يحتاج خطة علاجية');
});
