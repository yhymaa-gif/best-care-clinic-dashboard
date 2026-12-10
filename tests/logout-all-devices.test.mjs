import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { __test } from '../netlify/functions/auth.mjs';

function fakeSessions(records) {
  const data = new Map(Object.entries(records));
  return {
    data,
    async *list() { const keys = [...data.keys()]; yield { blobs: keys.slice(0, 2).map(key => ({ key })) }; yield { blobs: keys.slice(2).map(key => ({ key })) }; },
    async get(key) { return data.get(key) ?? null; },
    async delete(key) { data.delete(key); }
  };
}

test('logout-all ends every session of the account and leaves other accounts signed in', async () => {
  const sessions = fakeSessions({
    'sessions/a': { user: { username: 'admin1' } }, 'sessions/b': { user: { username: 'dr1' } },
    'sessions/c': { user: { username: 'admin1' } }, 'sessions/d': { user: { username: 'admin10' } }, 'sessions/e': null
  });
  assert.equal(await __test.endUserSessions(sessions, 'admin1'), 2);
  assert.deepEqual([...sessions.data.keys()], ['sessions/b', 'sessions/d', 'sessions/e']);
  assert.equal(await __test.endUserSessions(sessions, 'nobody'), 0);
});

test('logout-all is authenticated, admin-gated for other accounts, bilingual and confirmed in the UI', async () => {
  const api = await readFile(new URL('../netlify/functions/auth.mjs', import.meta.url), 'utf8');
  const action = api.slice(api.indexOf("action === 'logout-all'"), api.indexOf("action === 'change-password'"));
  assert.ok(api.indexOf('const session = await sessionFrom(request);') < api.indexOf("action === 'logout-all'"));
  assert.match(action, /target !== session\.user\.username && session\.user\.role !== 'admin'/);
  assert.match(action, /self \? \{ 'set-cookie': clearCookie \}/);
  const ui = await readFile(new URL('../dashboard.js', import.meta.url), 'utf8');
  assert.match(ui, /تسجيل الخروج من كل الأجهزة/);
  assert.match(ui, /Sign out from all devices/);
  assert.match(ui, /if\(action==='logout-all'\)\{logoutAllDevices\(\);return\}/);
  assert.match(ui, /modern\.dataset\.modernAction='logout-all'/);
  assert.match(ui, /if\(!confirm\(lang==='en'\?'Sign out this account from ALL devices/);
  assert.match(ui, /\$\('logoutBtn'\)\.addEventListener\('click',logoutApp\);mountLogoutAllButton\(\);/);
});
