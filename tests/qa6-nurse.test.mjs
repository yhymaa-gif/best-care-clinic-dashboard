// QA6 — شاشة الممرضة: لافتة خطة اليوم حسب حالتها، قفل الإرسال فور ظهورها، وإشعار تبديل الملف قرب رقم الملف. بيانات مصطنعة.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = name => readFile(new URL(`../${name}`, import.meta.url), 'utf8');
const between = (src, start, end) => { const a = src.indexOf(start), b = src.indexOf(end, a); assert.ok(a >= 0 && b > a, `${start} … ${end}`); return src.slice(a, b); };
const normalizeMrn = value => String(value ?? '').replace(/[\s-]/g, '').toUpperCase();
const DAY = 864e5;

async function pendingHarness(plans) {
  const script = await read('quick-plan.js');
  const body = between(script, 'async function checkPendingPlan(', 'function resolvedItems(');
  let ready = 0;
  const h = new Function('normalizeMrn', 'request', 'onReady', `let previewMode=false,pendingPlan=null,pendingPlanKey='',duplicateBlockKey='',patientLookupKey='clinic-1|90001';const currentPatientKey=()=>'clinic-1|90001',emitQuickPlanState=()=>{},updateReady=()=>onReady();${body}return{run:()=>checkPendingPlan('clinic-1','90001','clinic-1|90001'),get plan(){return pendingPlan},get lock(){return duplicateBlockKey},day:quickPlanRiyadhDay};`)(
    normalizeMrn, async () => ({ ok: true, json: async () => ({ plans }) }), () => { ready += 1; });
  await h.run();
  return { h, ready: () => ready };
}

test('QA6-3: خطة اليوم لنفس الملف من البحث تقفل الإرسال فورًا (قبل أي 409)، وتُحمل حالتها مع اللافتة', async () => {
  const now = Date.now();
  const { h, ready } = await pendingHarness([
    { id: 'a'.repeat(64), patientMrn: '90001', status: 'approved', createdAt: now - 60_000 },
    { id: 'b'.repeat(64), patientMrn: '90001', status: 'pending_review', createdAt: now - 3 * DAY },
    { id: 'c'.repeat(64), patientMrn: '90002', status: 'pending_review', createdAt: now }
  ]);
  assert.equal(h.plan.id, 'a'.repeat(64), 'today’s plan wins over an older pending one');
  assert.equal(h.plan.status, 'approved');
  assert.equal(h.plan.today, true);
  assert.equal(h.lock, 'clinic-1|90001', 'locked for this file at once');
  assert.ok(ready() >= 1, 'the submit button state is refreshed');
});

test('QA6-3: خطة أقدم بانتظار المراجعة تُعرض باللافتة فقط ولا تقفل؛ المحذوفة تُتجاهل', async () => {
  const now = Date.now();
  const older = await pendingHarness([
    { id: 'b'.repeat(64), patientMrn: '90001', status: 'pending_review', createdAt: now - 3 * DAY },
    { id: 'd'.repeat(64), patientMrn: '90001', status: 'approved', createdAt: now, deletedAt: now }
  ]);
  assert.equal(older.h.plan.id, 'b'.repeat(64));
  assert.equal(older.h.plan.today, false);
  assert.equal(older.h.lock, '', 'an older plan does not lock (the server allows a new day)');
  const none = await pendingHarness([{ id: 'e'.repeat(64), patientMrn: '90001', status: 'approved', createdAt: now - 3 * DAY }]);
  assert.equal(none.h.plan, null, 'an older approved plan shows no banner');
  // اليوم بتوقيت الرياض كما في مفتاح اليوم في الخادم
  assert.equal(older.h.day(Date.UTC(2026, 11, 12, 21, 30)), '2026-12-13');
  assert.equal(older.h.day(Date.UTC(2026, 11, 12, 20, 30)), '2026-12-12');
});

test('QA6-3: يُفك القفل بتغيير الملف أو «خطة جديدة»، ورد 409 يحمل حالة الخطة الموجودة', async () => {
  const script = await read('quick-plan.js');
  assert.match(script, /function invalidatePatient\(\)\{[^\n]*duplicateBlockKey='';/);
  assert.match(script, /\$\('newPlan'\)\.addEventListener\('click',\(\)=>\{[^\n]*duplicateBlockKey='';/);
  assert.match(script, /const duplicateBlocked=\(\)=>Boolean\(duplicateBlockKey&&duplicateBlockKey===patientLookupKey&&pendingPlan&&!submittedPlan\);/);
  assert.match(script, /DUPLICATE_SAME_DAY'\)\{if\(error\.planId\)\{pendingPlan=\{[^}]*status:error\.existingStatus\|\|'pending_review',today:true\}/);
});

test('QA6-2: نص لافتة خطة اليوم حسب الحالة: المعتمدة «فتح للعرض» والمعلّقة «فتح وتعديل»، بلغتين', async () => {
  const layer = await read('ui-v2-quickplan.js');
  const approved = new Function('planState', `${layer.match(/const pendingApproved=\(\)=>[^\n]*;/)[0]}return pendingApproved();`);
  assert.equal(approved({ pendingPlan: { status: 'approved' } }), true);
  assert.equal(approved({ pendingPlan: { status: 'completed' } }), true);
  assert.equal(approved({ pendingPlan: { status: 'pending_review' } }), false);
  assert.equal(approved({ pendingPlan: null }), false);
  const post = between(layer, 'function postRender(){', 'const engineView=');
  // قرار المالك 2026-12-12: «أُرسلت — بانتظار اعتماد الإدارة» أو «اعتمدتها الإدارة» (لا ذكر للطبيب)
  const adminApproved = new Function('planState', `${layer.match(/const pendingApproved=\(\)=>[^\n]*;/)[0]}${layer.match(/const pendingAdminApproved=\(\)=>[^\n]*;/)[0]}return pendingAdminApproved();`);
  assert.equal(adminApproved({ pendingPlan: { status: 'approved', approvedVia: 'administration' } }), true);
  assert.equal(adminApproved({ pendingPlan: { status: 'approved' } }), false, 'an optional clinic sign-off is not administration approval');
  assert.match(post, /pendingAdminApproved\(\)\?L\('✓ اعتمدتها الإدارة — خطة اليوم لهذا المريض · فتح للعرض','✓ Approved by administration — today’s plan for this patient · open to view'\):pendingApproved\(\)\?L\('⏳ أُرسلت للتنسيق — بانتظار اعتماد الإدارة · فتح للعرض'/);
  assert.match(post, /L\('⏳ أُرسلت للتنسيق — بانتظار اعتماد الإدارة · فتح وتعديل','⏳ Sent to coordination — awaiting administration approval · open and edit'\)/);
  assert.doesNotMatch(post, /الطبيب|dentist/);
  assert.match(post, /slots\.pending\.classList\.toggle\('is-approved',Boolean\(pending\)&&pendingAdminApproved\(\)\)/);
  const send = between(layer, 'function send(){', '\nconst textOf');
  assert.match(send, /pendingApproved\(\)\?L\('الإرسال مقفل لهذا الملف: اعتُمدت له خطة اليوم — افتحها من «فتح للعرض»/);
  const css = await read('quick-plan-runtime.css');
  assert.match(css, /body\.qp-v2 \.qp-pending\.is-approved\{[^}]*color:#0b5a30/);
});

test('QA6-4: إشعار «حُفظت خطة الملف السابق مسودةً» يظهر قرب حقل رقم الملف (خانة qpPendingSlot) لا أسفل الصفحة', async () => {
  const layer = await read('ui-v2-quickplan.js');
  assert.match(layer, /fileNote=make\('div','qp-file-note',\{role:'status',id:'qpFileNote'\}\)/);
  assert.match(layer, /pendingSlot\.append\(slots\.fileNote,slots\.pending\)/);
  const restore = between(layer, 'function restoreDraft(key){', '/* المخطط ينتقل');
  assert.match(restore, /fileInfo=movedPlan\?/);
  assert.doesNotMatch(restore, /(^|[^e])info=movedPlan/, 'no longer in the send-area note');
  const post = between(layer, 'function postRender(){', 'const engineView=');
  assert.match(post, /slots\.fileNote\.hidden=!fileText;/);
  const css = await read('quick-plan-runtime.css');
  assert.match(css, /body\.qp-v2 \.qp-file-note\[hidden\]\{display:none!important\}/);
});
