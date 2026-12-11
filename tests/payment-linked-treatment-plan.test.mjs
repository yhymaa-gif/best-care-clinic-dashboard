import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = file => readFile(new URL(`../${file}`, import.meta.url), 'utf8');

test('a payment order creates a linked plan only when no plan already exists', async () => {
  const dashboard = await read('dashboard.js');
  const ensureStart = dashboard.indexOf('async function ensureTreatmentPlanFromPayment');
  const ensureEnd = dashboard.indexOf('function syncPaymentPlanChoice', ensureStart);
  const ensureSource = dashboard.slice(ensureStart, ensureEnd);

  assert.ok(ensureStart > 0);
  assert.match(ensureSource, /existingResponse=await request\(`\$\{PLAN_API\}\?\$\{params\.toString\(\)\}`/);
  assert.match(ensureSource, /if\(existing\.exists&&existing\.plan\)/);
  assert.ok(ensureSource.indexOf('if(existing.exists&&existing.plan)') < ensureSource.indexOf("method:'PUT'"));
  assert.match(ensureSource, /buildPaymentLinkedTreatmentPlan/);
  assert.match(ensureSource, /createIfMissing:true/);
  assert.match(ensureSource, /if\(saved\.existing&&saved\.plan\)/);
  assert.match(ensureSource, /verifyPaymentLinkedTreatmentPlan\(params,plan\.meta\.planNo\)/);
  assert.match(ensureSource, /indexPaymentLinkedTreatmentPlanWithRetry\(plan,patient\)/);
  assert.match(ensureSource, /registryPending:!indexed/);
  assert.match(await read('netlify/functions/treatment-plan.mjs'), /if \(body\.createIfMissing === true\)/);
  assert.match(dashboard, /if\(paymentRequired\)[\s\S]*?ensureTreatmentPlanFromPayment\(p,selection\.items,paymentRequestedAt,\{vatConfirmed:paymentPlanVatConfirmed\}\)/);
});

test('doctor payment plans are share-ready only after explicit price and VAT confirmation', async () => {
  const [dashboard, planApi, registryApi] = await Promise.all([
    read('dashboard.js'),
    read('netlify/functions/treatment-plan.mjs'),
    read('netlify/functions/treatment-plan-registry.mjs')
  ]);

  assert.match(dashboard, /function paymentLinkedPlanStatus\(\{priced=false,vatConfirmed=false\}=\{\}\)\{return VIEW_MODE==='clinic'&&priced&&vatConfirmed\?'submitted':'draft'\}/);
  assert.match(dashboard, /vatConfirmed:Boolean\(vatConfirmed\)/);
  assert.match(dashboard, /paymentPlanVatConfirmedCheck/);
  assert.match(dashboard, /sourceType:'payment_order'/);
  assert.match(dashboard, /sourcePaymentRequestedAt:Number\(requestedAt\)/);
  assert.match(planApi, /\['payment_order', 'quick_plan'\]\.includes\(plan\?\.meta\?\.sourceType\)/);
  assert.match(registryApi, /\['payment_order', 'quick_plan'\]\.includes\(body\?\.sourceType\)/);
});

test('payment and plan actions use matching icon controls and expose signature sharing', async () => {
  const [dashboard, dashboardCss, center, planClient, index] = await Promise.all([
    read('dashboard.js'),
    read('dashboard.css'),
    read('treatment-plans.js'),
    read('treatment-plan.js'),
    read('index.html')
  ]);

  assert.match(index, /completion-choice-icon/);
  assert.match(dashboardCss, /\.payment-workflow-actions/);
  assert.match(dashboardCss, /\.payment-linked-plan-action\.ready/);
  assert.match(dashboard, /data-plan-center-share=/);
  assert.match(dashboard, /data-payment-plan-share=/);
  assert.match(dashboard, /مشاركة الخطة والتوقيع/);
  assert.match(center, /data-share=/);
  assert.match(planClient, /requestedAction=params\.get\('action'\)==='share'/);
  assert.match(planClient, /focusRequestedAction/);
});

test('payment procedures seed plan quantities and catalog prices; teeth come only from the doctor-picked teeth', async () => {
  const [dashboard, planClient] = await Promise.all([read('dashboard.js'), read('treatment-plan.js')]);
  assert.match(dashboard, /const price=paymentPriceFor\(item,free\);/);
  assert.match(dashboard, /if\(free\)return\{beforePrice:0,afterPrice:0,unitPrice:0,priceSource:'free'\};/);
  assert.match(dashboard, /teeth:\(Array\.isArray\(item\?\.teeth\)\?item\.teeth:\[\]\)\.filter\(tooth=>\/\^\[1-4\]\[1-8\]\$\/\.test\(String\(tooth\)\)\)\.slice\(0,32\),qty:Math\.max/);
  assert.match(planClient, /function applyPaymentSourceToNewPlan\(previous=null\)/);
  assert.match(planClient, /teeth:\(Array\.isArray\(item\.teeth\)\?item\.teeth:\[\]\)\.map\(String\)\.filter\(tooth=>\/\^\[1-4\]\[1-8\]\$\/\.test\(tooth\)\)/);
  assert.match(planClient, /state\.financial\.vatConfirmed=false/);
});

test('manual payment plan option creates a separate addendum and preserves the previous plan', async () => {
  const [dashboard, planClient, planApi] = await Promise.all([
    read('dashboard.js'),
    read('treatment-plan.js'),
    read('netlify/functions/treatment-plan.mjs')
  ]);

  assert.match(dashboard, /function openTreatmentPlan\(id,\{share=false,newPlan=false\}=\{\}\)/);
  assert.match(dashboard, /params\.set\('newPlan','1'\)/);
  assert.match(dashboard, /openTreatmentPlan\(p\.id,\{newPlan:true\}\)/);
  assert.match(dashboard, /إضافة خطة علاجية إضافية/);
  assert.match(dashboard, /if\(paymentPlanResult\.created\)current\.treatmentPlanPrintedAt=0/);
  assert.match(planClient, /const requestedNewPlan=params\.get\('newPlan'\)==='1'/);
  assert.match(planClient, /function startRequestedNewPlan\(previousPlan\)/);
  assert.match(planClient, /state\.meta\.relation=previousPlanNo\?'addendum':'standalone'/);
  assert.match(planClient, /state\.meta\.parentPlanNo=previousPlanNo/);
  assert.match(planApi, /versionedPlanKey\(clinicId, date, patientId, existing\.plan\.meta\.planNo\)/);
});
