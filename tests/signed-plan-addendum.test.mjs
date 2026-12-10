import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('a signed plan is never edited: new paid procedures are suggested as an addendum the patient signs', async () => {
  const script = await readFile(new URL('../dashboard.js', import.meta.url), 'utf8');
  assert.match(script, /signedPlan=hasExistingPlan&&effectiveTreatmentPlanStatus\(patient\)==='approved_signed'/);
  assert.match(script, /suggestAddendum=Boolean\(signedPlan&&\$\('paymentRequiredCheck'\)\?\.checked&&paymentSelectionHasProcedures\(\)\)/);
  assert.match(script, /الخطة الحالية موقّعة ومحمية؛ تُضاف هذه الإجراءات بأسنانها في ملحق جديد يُرسل للمريض للتوقيع\./);
  const plan = await readFile(new URL('../treatment-plan.js', import.meta.url), 'utf8');
  assert.match(plan, /state\.meta\.relation=previousPlanNo\?'addendum':'standalone';/);
});
