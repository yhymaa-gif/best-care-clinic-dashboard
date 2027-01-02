// donefix (2026-12-12) — شاشة «مكتمل»: الخطة تظهر خلال ثوانٍ (طلبات متوازية، الخطة لا تنتظر الزيارات السابقة)،
// «من الخطة» بلا سعر حتى توقيع المريض، وسعر قابل للتعديل في المراجعة (رفع الخط الأحمر 7 بطلب المالك). بيانات مصطنعة.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';

const read = file => readFile(new URL(`../${file}`, import.meta.url), 'utf8');
const [dash, ui, state, css, indexHtml] = await Promise.all([read('dashboard.js'), read('ui-v2.js'), read('netlify/functions/state.mjs'), read('ui-v2.css'), read('index.html')]);
const between = (source, from, to) => { const start = source.indexOf(from); assert.ok(start >= 0, from); const end = source.indexOf(to, start + from.length); assert.ok(end > start, to); return source.slice(start, end); };
const fnSource = name => between(dash, `function ${name}(`, '\n}\n') + '\n}\n';
const fnLine = name => between(dash, `function ${name}(`, '\n') + '\n';

function contextHarness({ record = null, file = '20000' } = {}) {
  const calls = [], pending = new Map(), updates = [], pricing = [];
  const respond = (match, body, ok = true) => { const entry = [...pending.entries()].find(([url]) => url.includes(match)); assert.ok(entry, `request ${match} was sent`); pending.delete(entry[0]); entry[1]({ ok, json: async () => body }); };
  const ctx = vm.createContext({
    URLSearchParams, Promise, Array, String, Number, Boolean, Object, Map, Set, JSON, Error, Date,
    ACTIVE_CLINIC_ID: 'clinic-3', PLAN_API: '/api/treatment-plan', PATIENT_PROFILE_API: '/api/patient-profile', selectedDate: '2026-12-12',
    currentClinic: { doctorName: 'طبيب تجريبي', name: 'عيادة 3' },
    patientById: id => ({ id, name: 'مريض تجريبي', file }), patientWithDirectoryIdentity: patient => patient, treatmentPlanRecord: () => record,
    completionAwaitingSync: () => false, paymentProcedureCatalog: () => [{ id: 'root-canal', name: 'علاج عصب' }], loadPaymentPlanPrices() {},
    setCompletionPlanPricing: (...args) => pricing.push(args), isZeroFileNumber: value => /^0+$/.test(String(value ?? '').trim()),
    request: url => { calls.push(url); return new Promise(resolve => pending.set(url + '#' + calls.length, resolve)); }
  });
  vm.runInContext([fnLine('toLatinDigits'), fnSource('normalizedPlanFile'), fnLine('costedPlanSigned')].join('\n'), ctx);
  const method = between(dash, '  async completionContext(id,onUpdate){', '\n  /* يملأ نافذة «مكتمل» الحالية');
  vm.runInContext(`this.bridge={${method}}`, ctx);
  return { ctx, calls, respond, updates, pricing, run: () => ctx.bridge.completionContext('p1', value => updates.push(value)) };
}
const plain = value => JSON.parse(JSON.stringify(value));
const tick = () => new Promise(resolve => setTimeout(resolve, 0));
const costed = (meta = {}) => ({ plan: { meta: { status: 'draft', ...meta }, phases: [{ kind: 'initial', items: [{ code: 'root-canal', teeth: ['14', '13'] }] }, { kind: 'prosthetic', items: [{ code: 'ceramic-crown', teeth: ['11'] }] }] } });
const quick = (extra = {}) => ({ id: 'q'.repeat(64), patientMrn: '20000', status: 'pending_review', updatedAt: 5, items: [{ toothNumber: '14', procedureId: 'root-canal' }, { toothNumber: '13', procedureId: 'root-canal' }, { toothNumber: '11', procedureId: 'ceramic-crown', category: 'prosthetic' }], ...extra });

test('donefix: the three requests start together, the plan by ?mrn= only, and the plan shows before previous visits arrive', async () => {
  const h = contextHarness({ record: { planNo: 'TP-1', sourcePatientId: 'qa-p1', sourceDate: '2026-12-12', clinicId: 'clinic-3', status: 'draft' } });
  const done = h.run();
  await tick();
  assert.equal(h.calls.length, 3, 'costed plan, this file’s quick plans and previous visits are requested in parallel');
  assert.ok(h.calls.some(url => url === '/api/quick-treatment-plans?clinic=clinic-3&mrn=20000'), h.calls.join(' '));
  assert.ok(!h.calls.some(url => /quick-treatment-plans\?clinic=clinic-3$/.test(url)), 'never the whole clinic list');
  h.respond('/api/treatment-plan?', costed()); await tick(); await tick();
  const shown = h.updates.at(-1);
  assert.equal(shown.loading, true, 'previous visits still loading');
  assert.deepEqual(plain(shown.plan.items.map(item => [item.code, item.teeth.join(',')])), [['root-canal', '14,13'], ['ceramic-crown', '11']]);
  assert.equal(shown.plan.signed, false);
  h.respond('quick-treatment-plans', { plans: [quick()] });
  h.respond('patient-profile', { appointments: [{ id: 'old', date: '2026-12-10', paymentItems: [{ code: 'root-canal', teeth: ['14'] }] }] });
  const result = await done;
  assert.equal(result.loading, false); assert.deepEqual(plain(result.errors), []);
  assert.deepEqual(plain(result.history), [{ date: '2026-12-10', code: 'root-canal', teeth: ['14'] }]);
  assert.equal(result.plan.planNo, 'TP-1', 'the costed plan is not replaced by the quick plan');
});

test('donefix: no registry record → the quick plan shows at once, then its linked costed plan (with signature state) replaces it', async () => {
  const h = contextHarness();
  const done = h.run(); await tick();
  assert.equal(h.calls.length, 2);
  h.respond('quick-treatment-plans', { plans: [quick({ costPlan: { planNo: 'TP-Q', patientId: 'qa-p1', date: '2026-12-11', clinicId: 'clinic-3' } }), quick({ id: 'x'.repeat(64), patientMrn: 'A20000', updatedAt: 9 }), quick({ id: 'y'.repeat(64), patientMrn: '020000', updatedAt: 9 })] });
  await tick(); await tick();
  assert.equal(h.updates.at(-1).plan.source, 'quick', 'shown before the costed plan arrives');
  assert.deepEqual(plain(h.updates.at(-1).plan.items.map(item => item.teeth.join(','))), ['14,13', '11'], 'A-prefix and leading-zero files are not linked');
  await tick();
  assert.ok(h.calls.some(url => url.includes('planNo=TP-Q') && url.includes('date=2026-12-11')), 'costed plan fetched from the quick plan link');
  h.respond('planNo=TP-Q', costed({ status: 'approved_signed', consentMethod: 'admin_verified', consentEvidenceId: 'ev-1', patientAcceptedAt: 5 }));
  h.respond('patient-profile', { appointments: [] });
  const result = await done;
  assert.equal(result.plan.planNo, 'TP-Q'); assert.equal(result.plan.signed, true);
  assert.equal(h.pricing.at(-1)[1].planNo, 'TP-Q');
});

test('donefix: failures end loading with an error (never stuck), and a zero file number makes no plan request', async () => {
  const h = contextHarness();
  const done = h.run(); await tick();
  h.respond('quick-treatment-plans', {}, false);
  h.respond('patient-profile', {}, false);
  const result = await done;
  assert.equal(result.loading, false);
  assert.deepEqual([...result.errors].sort(), ['history', 'plan']);
  const zero = contextHarness({ file: '0' });
  const out = await zero.run();
  assert.equal(zero.calls.length, 0); assert.equal(out.loading, false); assert.equal(out.plan, null);
});

test('donefix: «مكتمل» UI draws each part on arrival, keeps the doctor’s selection, and offers «إعادة المحاولة» — no polling', () => {
  const load = between(ui, '  async function loadContext(patientId,mode,choiceLabel,choice){', '\n  /* سطر حالة فوق الشاشة');
  assert.match(load, /B\.completionContext\(patientId,apply\)/);
  assert.match(load, /touched&&linesSame/);
  assert.doesNotMatch(load, /setInterval|setTimeout/);
  const status = between(ui, '  function renderStatus(){', 'statusBar.addEventListener(');
  assert.match(status, /L\('من الخطة','From the plan'\)/);
  // Owner decision 2026-12-15: plan items are priced before signature, so the «no prices until signed» note is gone.
  assert.doesNotMatch(status, /بلا أسعار حتى توقيع المريض/);
  assert.match(status, /data-done-retry>\$\{esc\(L\('↻ إعادة المحاولة','↻ Retry'\)\)\}/);
  assert.match(css, /\.v2-done-retry\{min-height:44px/);
  assert.match(css, /html\[data-theme="dark"\] body\.ui-v2 #v2Done \.v2-done-status/);
  const method = between(dash, '  async completionContext(id,onUpdate){', '\n  /* يملأ نافذة «مكتمل» الحالية');
  assert.doesNotMatch(method, /setInterval|setTimeout/);
  assert.ok(Buffer.byteLength(indexHtml) < 80 * 1024, 'no new markup in index.html');
});

test('donefix: cache versions bumped for every changed asset', async () => {
  const [sw, qpHtml, reviewHtml, planHtml] = await Promise.all([read('service-worker.js'), read('quick-plan.html'), read('quick-plan-review.html'), read('treatment-plan.html')]);
  assert.match(sw, /const CACHE_NAME='[^']*-donefix[^']*';/);
  for (const name of ['patient-summary', 'costed-approval-rule', 'dashboard']) assert.match(indexHtml, new RegExp(`${name}\\.js\\?v=20261(?:21[23569]|22[0236])(df|lb|pp|wk|vm|rq|pr|pf|db|dn|pd|ps|p2|ea|s6|sc|na|bh|bs|ba|sn|np|pc|nc|ng|au|pq|dg|bi|ri|io|cp|fd|fe|ff|fg|fh|fj|fk|fl|fn|fo|fp|fr|fs|ft|fu|fv|fw|fx|fy|fz)`));
  assert.match(dash, /const V='20261(?:21[23569]|22[0236])-(donefix|ui-v2-lab|ui-v2-progress|ui-v2-weekdays|ui-v2-viewfloat|ui-v2-reqfloat|ui-v2-planprice|ui-v2-partfree|ui-v2-patientsdb|ui-v2-desknavfix|ui-v2-profileibn|ui-v2-adminalrt|ui-v2-paydiscnt|ui-v2-plansignd|ui-v2-plansign2|ui-v2-declutter|ui-v2-alertsgrp|ui-v2-sametooth|ui-v2-endoadmin|ui-v2-bookwizrd|ui-v2-bookwizr2|ui-v2-bookwizr3|ui-v2-bookwizr4|ui-v2-otp6digit|ui-v2-addfromrq|ui-v2-schedscan|ui-v2-noanswer1|ui-v2-bookhub01|ui-v2-bookscrn1|ui-v2-bookattn1|ui-v2-scanclear|ui-v2-newpatnt1|ui-v2-planscntr|ui-v2-needcount|ui-v2-notifgrp1|ui-v2-plansumm1|ui-v2-bigicons1|ui-v2-rowicons2|ui-v2-iosrows1|ui-v2-costedpp1|ui-v2-fastdone1|ui-v2-fastdone2|ui-v2-fastdone3|ui-v2-fastdone4|ui-v2-fastdone5|ui-v2-fastdone7|ui-v2-fastdone8|ui-v2-fastdone9|ui-v2-fastdon10|ui-v2-fastdon11|ui-v2-fastdon12|ui-v2-fastdon13|ui-v2-fastdon14|ui-v2-fastdon15|ui-v2-fastdon16|ui-v2-fastdon17|ui-v2-fastdon18|ui-v2-fastdon19|ui-v2-fastdon20|ui-v2-fastdon21)';/, 'ui-v2.css / ui-v2.js bundle version');
  assert.match(qpHtml, /quick-plan\.js\?v=20261212-donefix/); assert.match(qpHtml, /ui-v2-quickplan\.js\?v=20261212-donefix/);
  assert.match(reviewHtml, /quick-plan-review\.js\?v=2026121[23]-(?:donefix|progress|editappr|easyedit)/);
  assert.match(planHtml, /costed-approval-rule\.js\?v=20261212-donefix/); assert.match(planHtml, /treatment-plan\.js\?v=20261212-(?:donefix|progress)/);
});

test('donefix: plan items are «from the plan» and priced from the plan, else the price list', () => {
  const ctx = vm.createContext({ Number, String, Boolean, Map, Set, Math, Array, pendingCompletionId: 'p1', paymentPlanPrices: { prices: new Map([['root-canal', { before: 900, after: 800, included: false }]]) }, $: () => null });
  vm.runInContext([fnSource('planPriceMapFromPlan'), between(dash, 'let completionPlanPricing=', 'function paymentPriceFor('), fnSource('paymentPriceFor')].join('\n'), ctx);
  const plan = (meta = {}) => ({ meta: { status: 'approved_signed', consentMethod: 'admin_verified', consentEvidenceId: 'ev', patientAcceptedAt: 5, ...meta }, phases: [{ items: [{ code: 'root-canal', unitPriceBefore: 500, unitPriceAfter: 400 }] }] });
  assert.equal(ctx.costedPlanSigned(plan().meta), true);
  for (const missing of [{ status: 'approved' }, { consentMethod: '' }, { consentEvidenceId: '' }, { patientAcceptedAt: 0 }]) assert.equal(ctx.costedPlanSigned(plan(missing).meta), false, JSON.stringify(missing));
  ctx.setCompletionPlanPricing('p1', { planNo: 'TP-1', codes: ['root-canal'], plan: plan() });
  assert.deepEqual({ ...ctx.paymentPriceFor({ id: 'root-canal', afterPrice: 300 }, false) }, { beforePrice: 500, afterPrice: 400, unitPrice: 400, priceSource: 'plan', fromPlan: true });
  // Owner decision 2026-12-15: an unsigned plan approved for pricing gives its price; otherwise the price list.
  ctx.setCompletionPlanPricing('p1', { planNo: 'TP-1', codes: ['root-canal'], plan: plan({ status: 'draft', adminApprovalStatus: 'approved' }) });
  assert.deepEqual({ ...ctx.paymentPriceFor({ id: 'root-canal', afterPrice: 300 }, false) }, { beforePrice: 500, afterPrice: 400, unitPrice: 400, priceSource: 'plan', fromPlan: true }, 'unsigned plan approved for pricing');
  ctx.setCompletionPlanPricing('p1', { planNo: 'TP-1', codes: ['root-canal'], plan: plan({ status: 'submitted' }) });
  assert.deepEqual({ ...ctx.paymentPriceFor({ id: 'root-canal', beforePrice: 350, afterPrice: 300 }, false) }, { beforePrice: 350, afterPrice: 300, unitPrice: 300, priceSource: 'catalog', fromPlan: true }, 'plan not approved for pricing: price-list price');
  ctx.setCompletionPlanPricing('p1', { planNo: 'TP-1', codes: ['root-canal'], plan: plan({ status: 'cancelled' }) });
  assert.deepEqual({ ...ctx.paymentPriceFor({ id: 'root-canal', afterPrice: '' }, false) }, { beforePrice: '', afterPrice: '', unitPrice: '', priceSource: 'plan_unpriced', fromPlan: true }, 'no plan price and no list price');
  assert.equal(ctx.paymentPriceFor({ id: 'cosmetic-filling', beforePrice: 300, afterPrice: 250 }, false).priceSource, 'catalog', 'items outside the plan unchanged');
  vm.runInContext("pendingCompletionId='p2'", ctx);
  assert.equal(ctx.paymentPriceFor({ id: 'root-canal', afterPrice: 300 }, false).priceSource, 'plan', 'another patient is not affected');
});

test('donefix: editable review price — numbers ≥0 with up to 2 decimals, empty allowed; negative/text rejected (red line 7 lifted by the owner for this step only)', () => {
  const ctx = vm.createContext({ Number, String, Math });
  vm.runInContext([fnLine('toLatinDigits'), fnSource('parseReviewPrice')].join('\n'), ctx);
  const p = value => ({ ...ctx.parseReviewPrice(value) });
  assert.deepEqual(p(''), { empty: true, value: null });
  assert.deepEqual(p('  '), { empty: true, value: null });
  assert.deepEqual(p('350.5'), { value: 350.5 });
  assert.deepEqual(p('0'), { value: 0 });
  assert.deepEqual(p('٣٥٠٫٧٥'), { value: 350.75 });
  for (const bad of ['-5', 'abc', '1.234', '12a', '1e3', '1000001', '.5']) assert.equal(p(bad).invalid, true, bad);
  const review = between(dash, 'function reviewCompletionChoices(', '/* «مكتمل» لا يُعلن النجاح');
  assert.match(review, /if\(!refreshPrices\(\)\)\{overlay\.querySelector\('\[aria-invalid="true"\]'\)\?\.focus\(\);return\}/);
  assert.match(review, /options\.sendLabel\?\(en\?'Send to reception':'إرسال للاستقبال'\)/);
  const markup = between(dash, 'function completionReviewProceduresMarkup(', 'function completionReviewMarkup(');
  assert.match(markup, /inputmode="decimal"/); assert.match(markup, /'سعر معدّل'/); assert.match(markup, /'الإجمالي المُدخل'/);
  const rows = between(dash, 'function completionReviewRows(', 'function reviewCompletionChoices(');
  assert.match(rows, /const canPrice=VIEW_MODE==='clinic'\|\|authUser\?\.role==='admin';/);
  assert.match(rows, /price:\(item\.priceSource==='plan'\|\|item\.priceSource==='catalog'\)&&/, 'the field is prefilled with the plan price, or the list price for any item (QA 2026-12-25: a blank field made the discount total incomplete)');
  const confirm = between(dash, 'async function confirmPatientCompletion(){', 'mutate(()=>{');
  assert.match(confirm, /priceSource:'manual',priceEdited:true/);
});

test('donefix: the server keeps a valid edited price and the «from the plan» marker only', () => {
  const start = state.indexOf('const cleanPaymentTeeth='), end = state.indexOf('const cleanPaymentReceipts=');
  const clean = new Function(`${state.slice(start, end)}; return cleanPaymentItems;`)();
  assert.deepEqual(clean([{ code: 'root-canal', name: 'علاج عصب', teeth: ['14'], unitPrice: 350.5, priceSource: 'manual', priceEdited: true, fromPlan: true }])[0], { code: 'root-canal', name: 'علاج عصب', quantity: 1, free: false, teeth: ['14'], unitPrice: 350.5, priceSource: 'manual', priceEdited: true, fromPlan: true });
  const bad = clean([{ code: 'c', name: 'x', unitPrice: -1, priceEdited: true, fromPlan: 'yes' }])[0];
  assert.equal('unitPrice' in bad, false); assert.equal('priceEdited' in bad, false); assert.equal('fromPlan' in bad, false);
  assert.equal(clean([{ code: 'c', name: 'x', unitPrice: 5, priceSource: 'hacked' }])[0].priceSource, 'catalog');
  assert.match(ui, /item\.fromPlan\?T\('· من الخطة','· from the plan'\)/);
  assert.match(ui, /item\.priceEdited\?T\('· سعر معدّل','· edited price'\)/);
});
