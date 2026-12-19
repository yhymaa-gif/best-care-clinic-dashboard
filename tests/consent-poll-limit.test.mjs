import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';

const read = file => readFile(new URL(`../${file}`, import.meta.url), 'utf8');

async function harness() {
  const script = await read('treatment-plan.js');
  const code = script.slice(script.indexOf('const CONSENT_POLL_INTERVAL_MS='), script.indexOf('const consentRetryWait='));
  assert.ok(code.length > 100, 'consent polling block found');
  const timers = new Map();
  let nextId = 1, now = 1_000_000, visibilityHandler = null;
  const fetchCalls = [];
  const env = {
    now: () => now,
    advance: ms => { now += ms; },
    timers,
    fetchCalls,
    document: { hidden: false, addEventListener: (type, fn) => { if (type === 'visibilitychange') visibilityHandler = fn; } },
    setVisibility(hidden) { env.document.hidden = hidden; visibilityHandler(); },
  };
  const context = vm.createContext({
    document: env.document,
    URL,
    Date: { now: () => now },
    CONSENT_API: '/api/treatment-plan-consent',
    setInterval: (fn, ms) => { const id = nextId++; timers.set(id, { fn, ms }); return id; },
    clearInterval: id => { timers.delete(id); },
    fetch: async url => { fetchCalls.push(url); return { ok: true, json: async () => ({ status: 'pending' }) }; },
  });
  vm.runInContext(`
    let preparedConsentUrl='https://example.test/consent.html?token=synthetic-token';
    let consentPollTimer=null;
    const state={meta:{status:'submitted'}};
    async function refreshAfterRemoteConsent(){}
    ${code}
    globalThis.api={startConsentPolling,pollConsentStatus,timerActive:()=>consentPollTimer!==null,setUrl:v=>{preparedConsentUrl=v},state};
  `, context);
  const tick = async () => { for (const { fn } of [...timers.values()]) await fn(); };
  return { api: context.api, env, tick };
}

test('consent polling runs every 12s while the tab is visible', async () => {
  const { api, env, tick } = await harness();
  api.startConsentPolling();
  assert.equal(env.timers.size, 1);
  assert.equal([...env.timers.values()][0].ms, 12000);
  await tick();
  assert.equal(env.fetchCalls.length, 1);
  assert.match(env.fetchCalls[0], /token=synthetic-token/);
});

test('consent polling stops after the 15-minute window', async () => {
  const { api, env, tick } = await harness();
  api.startConsentPolling();
  env.advance(15 * 60 * 1000 + 1);
  await tick();
  assert.equal(env.fetchCalls.length, 0, 'no request after the window');
  assert.equal(api.timerActive(), false);
  assert.equal(env.timers.size, 0);
});

test('hidden tab stops polling; returning checks once and restarts the window', async () => {
  const { api, env, tick } = await harness();
  api.startConsentPolling();
  env.setVisibility(true);
  assert.equal(env.timers.size, 0, 'no timer while hidden');
  env.advance(60 * 60 * 1000);
  env.setVisibility(false);
  await Promise.resolve(); await Promise.resolve();
  assert.equal(env.fetchCalls.length, 1, 'one immediate check on return');
  assert.equal(env.timers.size, 1, 'polling resumed with a fresh window');
  await tick();
  assert.equal(env.fetchCalls.length, 2);
});

test('polling does not start in a hidden tab or without a pending link', async () => {
  const { api, env } = await harness();
  env.document.hidden = true;
  api.startConsentPolling();
  assert.equal(env.timers.size, 0);
  env.document.hidden = false;
  api.setUrl('');
  api.startConsentPolling();
  assert.equal(env.timers.size, 0);
  api.setUrl('https://example.test/consent.html?token=synthetic-token');
  api.state.meta.status = 'signed';
  api.startConsentPolling();
  assert.equal(env.timers.size, 0);
});

test('polling stops itself once the plan is no longer awaiting signature', async () => {
  const { api, env, tick } = await harness();
  api.startConsentPolling();
  api.state.meta.status = 'signed';
  await tick();
  assert.equal(env.fetchCalls.length, 0);
  assert.equal(env.timers.size, 0);
});
