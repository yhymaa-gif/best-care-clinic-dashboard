// طلب د. يحيى 2026-12-31: ربط الخطة السريعة مع المسعّرة مع المنجز — بقواعد ثابتة، للعرض فقط، وقائمة «تحتاج مراجعة» بأسباب محددة.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as pp from '../plan-progress-view.js';
const dash = readFileSync(new URL('../dashboard.js', import.meta.url), 'utf8');
const view = readFileSync(new URL('../plan-progress-view.js', import.meta.url), 'utf8');

// بيانات مصطنعة
const quick = { id: 'q1', createdAt: Date.parse('2026-12-01T10:00:00+03:00'), items: [
  { procedureId: 'root-canal', toothNumber: '16' }, { procedureId: 'ceramic-crown', toothNumber: '16' },
  { procedureId: 'cosmetic-filling', toothNumber: '21' }, { procedureId: 'cosmetic-filling', toothNumber: '22' }] };
const costed = { meta: { planNo: 'TP-TEST-1', status: 'approved', sourceQuickPlanId: 'q1' }, phases: [{ kind: 'initial', items: [
  { code: 'root-canal', service: 'علاج عصب', teeth: ['16'], qty: 1, type: 'billable' },
  { code: 'cosmetic-filling', service: 'حشوة', teeth: [], qty: 1, type: 'billable' },
  { code: 'ceramic-veneer', service: 'فينير', teeth: ['11'], qty: 1, type: 'billable' },
  { code: 'xray', service: 'أشعة', teeth: [], qty: 1, type: 'included' }] }] };
const visits = [
  { date: '2026-11-20', paymentItems: [{ code: 'ceramic-crown', teeth: ['16'], quantity: 1 }] },            // قبل الخطة: لا يُحتسب
  { date: '2026-12-05', paymentItems: [{ code: 'root-canal', teeth: ['16'], quantity: 1 }] },
  { date: '2026-12-10', doneItems: [{ code: 'cosmetic-filling', teeth: [], quantity: 1 }, { code: 'place-post', teeth: ['16'], quantity: 1 }] }];

test('exact tooth+procedure links automatically; everything else lands in the review list with one precise reason', () => {
  const link = pp.buildPlanLink(quick, costed, visits);
  assert.equal(link.quickTotal, 4); assert.equal(link.costedTotal, 3, 'included items are not counted');
  assert.equal(link.priced, 2, 'root canal by tooth + one filling by procedure and count');
  assert.equal(link.done, 1, 'same strict rule as the progress ring: a record without a tooth number is not counted'); assert.equal(link.remaining, 3);
  assert.deepEqual(link.review.find(entry => entry.reason === 'no_tooth').candidates, ['21', '22']); assert.equal(link.linkedById, true); assert.equal(link.ok, false);
  assert.deepEqual(link.review.map(entry => `${entry.reason}:${entry.code}:${entry.tooth}`),
    ['unpriced:ceramic-crown:16', 'unpriced:cosmetic-filling:22', 'costed_only:ceramic-veneer:11', 'no_tooth:cosmetic-filling:', 'outside:place-post:16']);
  assert.deepEqual([...pp.PLAN_LINK_REASONS], ['unpriced', 'costed_only', 'outside', 'no_tooth']);
});

test('a fully consistent patient shows as linked, and no costed plan means no pricing complaints', () => {
  const plan = { id: 'q2', createdAt: Date.parse('2026-12-01T10:00:00+03:00'), items: [{ procedureId: 'root-canal', toothNumber: '36' }] };
  const priced = { meta: { status: 'approved_signed', sourceQuickPlanId: 'q2' }, phases: [{ kind: 'initial', items: [{ code: 'root-canal', teeth: ['36'], qty: 1, type: 'billable' }] }] };
  const ok = pp.buildPlanLink(plan, priced, [{ date: '2026-12-03', doneItems: [{ code: 'root-canal', teeth: ['36'] }] }]);
  assert.equal(ok.ok, true); assert.equal(ok.done, 1); assert.equal(ok.remaining, 0);
  const none = pp.buildPlanLink(plan, null, []);
  assert.equal(none.hasCosted, false); assert.equal(none.review.length, 0);
  assert.match(pp.planLinkHtml(ok, 'ar'), /✓ مترابطة/); assert.match(pp.planLinkHtml(ok, 'en'), /✓ Linked/);
  assert.match(pp.planLinkHtml(none, 'ar'), /لا توجد خطة مسعّرة لهذا المريض بعد/);
  assert.equal(pp.planLinkHtml(null, 'ar'), '');
});

test('the card is bilingual, escapes its text and never shows prices', () => {
  const html = pp.planLinkHtml(pp.buildPlanLink(quick, costed, visits), 'ar');
  for (const text of ['تحتاج مراجعة (5)', 'في الخطة السريعة وغير موجود في المسعّرة', 'في المسعّرة وغير موجود في الخطة السريعة', 'منجز خارج الخطة', 'منجز بلا رقم سن — لم يُحتسب في التقدم', 'الأسنان المحتملة', 'مربوطة بهذه الخطة السريعة برقم مرجعي']) assert.ok(html.includes(text), text);
  assert.match(pp.planLinkHtml(pp.buildPlanLink(quick, costed, visits), 'en'), /Needs review \(5\)/);
  assert.doesNotMatch(html, /amount|ريال|SAR|\d\s*ر\.س/i);
  const evil = pp.planLinkHtml(pp.buildPlanLink({ id: 'x', items: [{ procedureId: 'p<script>', toothNumber: '11', officialName: '<img onerror=1>' }] }, costed, []), 'ar');
  assert.doesNotMatch(evil, /<script>|<img/);
});

test('read-only and active: one extra read when the panel opens, same patient file only, no writes and no polling', () => {
  const block = dash.slice(dash.indexOf('async planProgressContext(id){'), dash.indexOf('openQuickPlanReview(id,plan){'));
  assert.match(block, /const \[plans,profile,costedRead\]=await Promise\.allSettled\(\[/);
  assert.equal((block.match(/\/api\/treatment-plan\?/g) || []).length, 1, 'the costed plan is read once, not twice');
  assert.match(block, /costedChecked:Boolean\(costedData\),costedPlan:costedData\?\.exists&&costedData\.plan\?costedData\.plan:null/);
  assert.doesNotMatch(block, /method:'(POST|PUT|PATCH|DELETE)'|setInterval/);
  assert.match(block, /if\(!raw\|\|isZeroFileNumber\(raw\)\)return \{\.\.\.base,noFile:true\};/, 'a real file number is still required');
  const model = view.slice(view.indexOf('export function buildPlanLink('), view.indexOf('export function planLinkHtml('));
  assert.doesNotMatch(model, /fetch\(|localStorage|patientName|phone/);
  assert.match(view, /context\.costedChecked \? buildPlanLink\(context\.plan, context\.costedPlan \|\| null, context\.appointments\) : null/, 'if the costed plan could not be read, the card stays hidden instead of guessing');
});
