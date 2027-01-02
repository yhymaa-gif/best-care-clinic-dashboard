import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const read = file => readFile(new URL(file, root), 'utf8');

test('completion modal offers a bilingual "patient needs a treatment plan" flag', async () => {
  const [script, css, html] = await Promise.all([read('dashboard.js'), read('dashboard.css'), read('index.html')]);
  assert.match(script, /function ensurePlanNeededChoice\(\)/);
  assert.match(script, /id="planNeededCheck" type="checkbox"/);
  assert.match(script, /'المريض يحتاج خطة علاجية'/);
  assert.match(script, /'Patient needs a treatment plan'/);
  assert.match(script, /resetPlanNeededChoice\(p\);[\s\S]*function openMissingPaymentOrder[\s\S]*resetPlanNeededChoice\(p\);/);
  assert.match(script, /const planNeeded=Boolean\(\$\('planNeededCheck'\)\?\.checked\)&&!createPlanDraft;/);
  assert.match(script, /p\.treatmentPlanNeededAt=planNeeded\|\|\(quickPlanDraft&&manualPlanDraft\)\?Date\.now\(\):0;/);
  assert.match(script, /\$\{planNeededBadgeMarkup\(p\)\}/);
  assert.match(script, /add\('plan_needed'/);
  assert.match(script, /function syncPaymentPlanChoice\(\)\{syncPaymentPlanChoiceCore\(\);syncPlanNeededChoiceState\(\)\}/);
  assert.match(css, /\.plan-needed-badge\{/);
  assert.match(css, /animation:planNeededPulse/);
  assert.match(css, /prefers-reduced-motion:reduce\)\{\.plan-needed-badge\{animation:none\}/);
  assert.match(css, /html\[data-theme="dark"\] \.plan-needed-badge/);
  assert.doesNotMatch(html, /planNeededCheck/, 'choice is injected by script to respect the index.html size budget');
});

test('flag stays until a plan is approved and signed after it', async () => {
  const script = await read('dashboard.js');
  const start = script.indexOf('function treatmentPlanSignedAt(');
  const end = script.indexOf('function planNeededBadgeMarkup(');
  const context = vm.createContext({ record: null, status: '' });
  vm.runInContext('function treatmentPlanRecord(){return record}function effectiveTreatmentPlanStatus(){return status}\n' + script.slice(start, end), context);
  const flagged = { treatmentPlanNeededAt: 500 };
  assert.equal(context.treatmentPlanNeeded({}), false);
  assert.equal(context.treatmentPlanNeeded(flagged), true);
  for (const status of ['draft', 'submitted', 'patient_accepted', 'approved', 'rejected', 'cancelled']) {
    context.record = { status, updatedAt: 900, approvedAt: 900 };
    assert.equal(context.treatmentPlanNeeded(flagged), true, status);
  }
  context.record = { status: 'approved_signed', approvedAt: 300, updatedAt: 900 };
  assert.equal(context.treatmentPlanNeeded(flagged), true, 'an older signed plan, reprinted later, does not clear a newer flag');
  context.record = { status: 'approved_signed', consentVerifiedAt: 800, approvedAt: 700 };
  assert.equal(context.treatmentPlanNeeded(flagged), false);
  context.record = null; context.status = 'approved_signed';
  assert.equal(context.treatmentPlanNeeded({ ...flagged, treatmentPlanUpdatedAt: 400 }), true);
  assert.equal(context.treatmentPlanNeeded({ ...flagged, treatmentPlanUpdatedAt: 600 }), false);
});

test('server keeps the flag and merge carries it with the completion status', async () => {
  const { __test } = await import(new URL('netlify/functions/state.mjs', root));
  assert.equal(__test.cleanPatient({ id: 'p1', treatmentPlanNeededAt: 1234 }).treatmentPlanNeededAt, 1234);
  assert.equal(__test.cleanPatient({ id: 'p1', treatmentPlanNeededAt: -5 }).treatmentPlanNeededAt, 0);
  assert.equal(__test.cleanPatient({ id: 'p1' }).treatmentPlanNeededAt, 0);

  const script = await read('dashboard.js');
  const required = script.slice(script.indexOf('function rootCanalAftercareRequired('), script.indexOf('function rootCanalAftercareButtonMarkup('));
  const merge = script.slice(script.indexOf('function paymentReceiptStamp('), script.indexOf('function announceSyncedState('));
  const context = vm.createContext({});
  vm.runInContext(`${required}\n${merge}`, context);
  const remote = { id: 'p1', status: 'active', statusUpdatedAt: 100, recordUpdatedAt: 900, treatmentPlanNeededAt: 0 };
  const local = { id: 'p1', status: 'done', completedAt: 800, statusUpdatedAt: 100, recordUpdatedAt: 100, treatmentPlanNeededAt: 800 };
  const merged = context.mergePatientVersions(remote, local);
  assert.equal(merged.status, 'done');
  assert.equal(merged.treatmentPlanNeededAt, 800);
});
