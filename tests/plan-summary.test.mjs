import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { summaryModel, summaryHtml, money } from '../plan-summary-view.js';

const read = name => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');
// بيانات مصطنعة فقط
const plan = (meta = {}) => ({
  meta: { planNo: 'TP-TEST-1', status: 'approved', ...meta },
  patient: { fullName: 'مريض تجريبي', fileNo: '9001' },
  financial: { vatMode: 'borne_by_state' },
  phases: [
    { title: 'المعالجات الأولية', titleEn: 'Preliminary treatment', items: [
      { code: 'root-canal', service: 'علاج عصب', teeth: ['16'], qty: 1, unitPriceBefore: 1200, unitPriceAfter: 1000, type: 'billable' },
      { code: 'cosmetic-filling', service: 'حشوة تجميلية', teeth: ['24', '25'], qty: 2, unitPriceBefore: 450, unitPriceAfter: 450, type: 'billable' },
      { code: 'xray', service: 'أشعة', teeth: [], qty: 1, unitPriceBefore: '', unitPriceAfter: '', type: 'included' },
      { code: '', service: '', teeth: [], qty: 1, unitPriceBefore: '', unitPriceAfter: '' }
    ] },
    { title: 'مرحلة فارغة', items: [] }
  ]
});

test('ملخص الخطة المسعّرة: الإجمالي والخصم والبنود المشمولة كما في صفحة الخطة', () => {
  const model = summaryModel(plan(), 'ar');
  assert.equal(model.count, 3); assert.equal(model.phases.length, 1);
  assert.deepEqual(model.totals, { before: 210000, after: 190000, saving: 20000, vat: 0, net: 190000 });
  assert.equal(model.final, true); assert.equal(model.signed, false); assert.equal(model.unpriced, 0);
  const html = summaryHtml(model, 'ar');
  assert.match(html, /الإجمالي المطلوب/); assert.match(html, /1,900 ر\.س/); assert.match(html, /مشمول/); assert.match(html, /لم يوقع المريض بعد/);
  assert.doesNotMatch(html, /<input|<textarea|contenteditable/);   // عرض فقط: لا إدخال مبالغ
  assert.equal(money(null), '—');
});

test('ملخص الخطة: خطة غير معتمدة أو ملغاة أو بلا أسعار تُنبَّه بوضوح، والضريبة 15% عند تفعيلها', () => {
  const draft = summaryModel(plan({ status: 'submitted' }), 'ar');
  assert.equal(draft.final, false); assert.match(summaryHtml(draft, 'ar'), /الأسعار غير نهائية/);
  assert.match(summaryHtml(summaryModel(plan({ status: 'cancelled' }), 'ar'), 'ar'), /لا يُحصَّل بناءً عليها/);
  const signed = summaryModel(plan({ status: 'approved_signed', consentMethod: 'digital', consentEvidenceId: 'e1', patientAcceptedAt: 5 }), 'en');
  assert.equal(signed.signed, true); assert.match(summaryHtml(signed, 'en'), /Signed by patient/); assert.match(summaryHtml(signed, 'en'), /Total due/);
  const vat = plan(); vat.financial.vatMode = 'standard_15';
  assert.deepEqual([summaryModel(vat).totals.vat, summaryModel(vat).totals.net], [28500, 218500]);
  const bare = plan(); bare.phases[0].items = [{ code: 'x', service: 'إجراء <b>', teeth: [], qty: 1, unitPriceBefore: '', unitPriceAfter: '' }];
  const bareModel = summaryModel(bare); assert.equal(bareModel.priced, false); assert.equal(bareModel.unpriced, 1);
  const bareHtml = summaryHtml(bareModel); assert.match(bareHtml, /لم تُسعَّر بعد/); assert.doesNotMatch(bareHtml, /<b>"|إجراء <b>/);
});

test('ملخص الخطة: زر في صف الاستقبال، جسر للقراءة فقط بلا جوال، والملفات في ذاكرة العمل دون اتصال', () => {
  const ui = read('ui-v2.js'), dash = read('dashboard.js'), tpl = read('ui-v2-templates.js'), gen = read('tools/build-ui-v2-templates.py'), worker = read('service-worker.js'), view = read('plan-summary-view.js'), css = read('plan-summary-view.css');
  assert.match(ui, /import\('\.\/plan-summary-view\.js\?v=20261227-plansum'\)/); assert.match(ui, /planSum:\(\)=>openPlanSummaryFor\(p\.id\)/);
  assert.match(tpl, /v2-plan-sum/); assert.match(gen, /v2-plan-sum/); assert.match(tpl, /\{\{t\.planSum\}\}/);
  const bridge = dash.slice(dash.indexOf('async planSummaryContext(id)'), dash.indexOf('async planSummaryContext(id)') + 1200);
  assert.match(bridge, /\/api\/treatment-plan\?/); assert.doesNotMatch(bridge, /mobile|phone|method:'PUT'|method:'POST'/); assert.match(bridge, /isZeroFileNumber/);
  assert.ok(worker.includes("'./plan-summary-view.js',") && worker.includes("'./plan-summary-view.css',"));
  assert.doesNotMatch(view, /fetch\(|localStorage|sessionStorage/); assert.match(view, /SUMMARY_ASSET_VERSION = '20261227-plansum'/);
  assert.match(css, /html\[data-theme=dark\] \.ps-card/); assert.match(css, /min-height:44px/);
});
