import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { __test } from '../netlify/functions/quick-treatment-plans.mjs';

const nurse = { username: 'n1', role: 'clinic', clinicId: 'clinic-2', displayName: 'ممرضة' };
const account = { ...nurse, jobTitle: 'nurse' };

test('a nurse account of the same clinic may approve; other clinics, other jobs and suspended accounts may not', () => {
  assert.equal(__test.isVerifiedClinicNurse(nurse, account, 'clinic-2'), true);
  assert.equal(__test.isVerifiedClinicNurse(nurse, account, 'clinic-3'), false);
  assert.equal(__test.isVerifiedClinicNurse(nurse, { ...account, jobTitle: 'reception' }, 'clinic-2'), false);
  assert.equal(__test.isVerifiedClinicNurse(nurse, { ...account, disabled: true }, 'clinic-2'), false);
  assert.equal(__test.isVerifiedClinicNurse({ ...nurse, role: 'admin' }, account, 'clinic-2'), false);
  assert.equal(__test.isVerifiedClinicNurse(nurse, { ...account, username: 'other' }, 'clinic-2'), false);
  assert.equal(__test.isVerifiedClinicNurse(nurse, null, 'clinic-2'), false);
});

test('approval still records who approved, and the job title is set only by an admin', async () => {
  const [plans, auth, review] = await Promise.all(['netlify/functions/quick-treatment-plans.mjs', 'netlify/functions/auth.mjs', 'quick-plan-review.js'].map(path => readFile(new URL(`../${path}`, import.meta.url), 'utf8')));
  assert.match(plans, /return isVerifiedTreatingDentist\(user, account, config, clinicId\) \|\| isVerifiedClinicNurse\(user, account, clinicId\);/);
  assert.match(plans, /plan\.approvedBy = actorName\(user\);/);
  const create = auth.slice(auth.indexOf("action === 'users')"));
  assert.match(create, /session\.user\.role !== 'admin'/);
  assert.match(create, /\['doctor', 'nurse', 'reception'\]\.includes\(body\.jobTitle\)/);
  assert.match(review, /sessionUser\?\.jobTitle==='nurse'/);
});
