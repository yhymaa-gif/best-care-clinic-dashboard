// طلب المالك 2026-12-31: لكل يوم لون ثيم مميز، يمكن تعطيله بزر في الإعدادات.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const engine = readFileSync(new URL('../ui-v2-engine.js', import.meta.url), 'utf8');
const block = readFileSync(new URL('../day-theme.js', import.meta.url), 'utf8');

const hexes = text => [...text.matchAll(/#[0-9a-f]{6}/gi)].map(m => m[0].toLowerCase());
const luminance = hex => { const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const contrastWithWhite = hex => 1.05 / (luminance(hex) + 0.05);

test('only the dark brand greens are replaced — status, warning and tint colours are never in the map', () => {
  assert.match(block, /BRAND=\['#173d30','#176344','#174f3a','#164f3b','#2a9d8f'\]/);
  for (const forbidden of ['#b3261e', '#d9532f', '#e76f51', '#7a4b06', '#125c3b', '#e8f6ee', '#fff4df']) assert.equal(block.toLowerCase().includes(forbidden), false, forbidden);
  /* 2026-12-31: استكمال العناصر التي بقيت خضراء — درجات هوية إضافية، ولون شريط «متابعة مرضى جميع العيادات» داخل قاعدته فقط حتى لا يتغير لون «معتمدة». */
  assert.match(block, /const ALIAS=\[\['#24503f',2\],\['#4b7a68',4\],\['#22877b',1\]\];/);
  assert.match(block, /const SCOPED=\[\['admin-hub-head','#14583f',0\],\['admin-hub-head','#24835e',1\]\];/);
  assert.match(block, /if\(scoped\)next=next\.replace\(SCOPED_RX/);
  assert.doesNotMatch(block, /BRAND=\[[^\]]*#24835e/, 'the approved-status green is never replaced globally');
});

test('Sunday keeps the original green; Monday purple, Tuesday blue, Wednesday teal; each theme defines all five brand colours', () => {
  assert.doesNotMatch(block, /\n  0:\{/, 'no theme for Sunday');
  assert.match(block, /1:\{id:'purple'/); assert.match(block, /2:\{id:'blue'/); assert.match(block, /3:\{id:'teal'/);
  /* طلب المالك 2026-12-31: لا رمادي — الخميس والجمعة والسبت بنفسجي */
  assert.doesNotMatch(block, /slate/);
  for (const day of [4, 5, 6]) assert.match(block, new RegExp(`\\n  ${day}:\\{id:'purple'`));
  const lines = block.split('\n').filter(line => /^\s+\d:\{id:/.test(line));
  assert.equal(lines.length, 6);
  for (const line of lines) assert.equal(hexes(line).length, 5, line);
});

test('white text stays readable on every day colour (WCAG AA 4.5:1 on the two main colours)', () => {
  for (const line of block.split('\n').filter(l => /^\s+\d:\{id:/.test(l))) { const [deep, primary] = hexes(line); assert.ok(contrastWithWhite(deep) >= 4.5, `${deep} ${contrastWithWhite(deep).toFixed(2)}`); assert.ok(contrastWithWhite(primary) >= 4.5, `${primary} ${contrastWithWhite(primary).toFixed(2)}`); }
});

test('no warm (red/orange/amber) day colour that could be confused with late or needs-attention states', () => {
  for (const line of block.split('\n').filter(l => /^\s+\d:\{id:/.test(l))) for (const hex of hexes(line)) { const r = parseInt(hex.slice(1, 3), 16), b = parseInt(hex.slice(5, 7), 16); assert.ok(b >= r, `${hex} is warm`); }
});

test('can be switched off from the settings on this device, is off in dark mode, and adds no network or polling', () => {
  assert.match(block, /localStorage\.getItem\(DAY_THEME_KEY\)!=='off'/);
  assert.match(block, /anchor=document\.getElementById\('soundAlertsBtn'\)/, 'the switch lives in the settings menu');
  assert.match(block, /dayThemeEnabled\(\)&&!darkMode\(\)\?DAY_THEMES\[riyadhWeekday\(\)\]:null/);
  assert.match(block, /🎨 لون اليوم: متوقف \(أخضر دائمًا\)/); assert.match(block, /🎨 Day colour: off \(always green\)/);
  assert.doesNotMatch(block, /fetch\(|setInterval\(|XMLHttpRequest/);
  assert.match(block, /dayTheme\.painted\.forEach\(\(\[rule,text\]\)=>\{try\{rule\.style\.cssText=text\}catch\{\}\}\)/, 'switching off restores every stylesheet rule');
  assert.match(engine, /el\.setAttribute\(name,paint\(fill\(attr\.value,scope\)\)\);/);
  assert.match(engine, /const paint=value=>window\.BestCareDayTheme\?window\.BestCareDayTheme\.paint\(value\):value;/);
  assert.doesNotMatch(engine, /localStorage/, 'the template engine itself stores nothing');
  assert.match(readFileSync(new URL('../dashboard.js', import.meta.url), 'utf8'), /\['day-theme\.js','ui-v2-engine\.js'/, 'loaded before the engine');
  assert.match(readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8'), /'\.\/day-theme\.js',/);
});
