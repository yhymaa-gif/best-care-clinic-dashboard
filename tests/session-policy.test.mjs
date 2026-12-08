import test from 'node:test';
import assert from 'node:assert/strict';
import { __test as authPolicy } from '../netlify/functions/auth.mjs';
import { __test as sessionPolicy } from '../netlify/functions/lib/session.mjs';

const at = value => new Date(value).getTime();

test('idle protection pauses from 14:00 until before 23:00 Riyadh', () => {
  const cases = [
    ['2026-07-30T10:59:00Z', false],
    ['2026-07-30T11:00:00Z', true],
    ['2026-07-30T19:59:00Z', true],
    ['2026-07-30T20:00:00Z', false],
  ];
  for (const [value, expected] of cases) {
    assert.equal(authPolicy.idleProtectionPaused(at(value)), expected);
    assert.equal(sessionPolicy.idleProtectionPaused(at(value)), expected);
  }
});

test('server policies use a three-day idle threshold and a fourteen-day session', () => {
  assert.equal(authPolicy.IDLE_MS, 72 * 60 * 60 * 1000);
  assert.equal(sessionPolicy.IDLE_MS, 72 * 60 * 60 * 1000);
  assert.equal(authPolicy.SESSION_MAX_MS, 14 * 24 * 60 * 60 * 1000);
});

test('client idle sign-out matches the server idle threshold', async () => {
  const { readFile } = await import('node:fs/promises');
  const js = await readFile(new URL('../dashboard.js', import.meta.url), 'utf8');
  assert.match(js, /Date\.now\(\)-authLastActivity>=72\*60\*60\*1000/);
  assert.doesNotMatch(js, /authLastActivity>=5\*60\*60\*1000/);
});

test('sign-in copy describes the extended session in Arabic and English', async () => {
  const { readFile } = await import('node:fs/promises');
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const js = await readFile(new URL('../dashboard.js', import.meta.url), 'utf8');
  assert.match(html, /جلسة ممتدة حتى ١٤ يومًا/);
  assert.match(js, /جلسة ممتدة حتى ١٤ يومًا/);
  assert.match(js, /Extended session for up to 14 days/);
});
