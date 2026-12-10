import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { __test } from '../netlify/functions/auth.mjs';

test('user list masks contacts and never returns credentials', () => {
  const listed = __test.listedUser({ username: 'nurse1', displayName: 'ممرضة', role: 'clinic', clinicId: 'clinic-2', phone: '+966512345678', email: '', disabled: true, disabledAt: 5, createdAt: 1, secret: 'x' });
  assert.deepEqual(listed, { username: 'nurse1', displayName: 'ممرضة', role: 'clinic', clinicId: 'clinic-2', jobTitle: 'doctor', disabled: true, disabledAt: 5, createdAt: 1, contact: '•••678' });
  assert.equal(__test.contactHint({ email: 'reception@example.com' }), 're•••@example.com');
  assert.equal(__test.contactHint({}), '');
});

test('suspending is admin-only, protects the main account, ends sessions, and blocks new sign-ins', async () => {
  const source = await readFile(new URL('../netlify/functions/auth.mjs', import.meta.url), 'utf8');
  const status = source.slice(source.indexOf("action === 'user-status'"), source.indexOf("action === 'users')"));
  assert.match(status, /session\.user\.role !== 'admin'/);
  assert.match(status, /username === session\.user\.username \|\| username === bootstrapUser\(\)\?\.username/);
  assert.match(status, /disabled \? await endUserSessions\(store\('clinic-dashboard-auth-sessions'\), username\) : 0/);
  assert.match(source, /if \(user\?\.disabled\) return null;\n  return user && \(method === 'email'/);
  const list = source.slice(source.indexOf("action === 'users-list'"), source.indexOf("action === 'user-status'"));
  assert.match(list, /session\.user\.role !== 'admin'/);
  assert.match(list, /listedUser\(user\)/);
  assert.ok(source.indexOf("const session = await sessionFrom(request);\n  if (!session)") < source.indexOf("action === 'users-list'"));
});

test('admin users modal lists accounts with suspend / reactivate, bilingual and confirmed', async () => {
  const script = await readFile(new URL('../dashboard.js', import.meta.url), 'utf8');
  assert.match(script, /function openUsersModal\(\)\{openModal\('usersModal'\);\$\('usersError'\)\.textContent='';mountUserJobTitleField\(\);loadUsersList\(\)\}/);
  assert.match(script, /if\(disable&&!confirm\(/);
  assert.match(script, /'⏸ إيقاف'/);
  assert.match(script, /'⏸ Suspend'/);
});
