// قارئ «كشف المواعيد»: منطق التخطيط والمطابقة مع قاعدة المرضى. كل البيانات مصطنعة.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { VALID, bestArabicLine, buildDirectoryIndex, choose, findLayout, inkBox, linePositions, otsu, planAdditions, resolveIdentity, rowTimes, settled, to24 } from '../schedule-scan-core.js';
import * as core from '../schedule-scan-core.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = name => readFileSync(join(root, name), 'utf8');
const votes = entries => new Map(Object.entries(entries));
const directory = buildDirectoryIndex({
  a: { fullName: 'مريض تجريبي أول', fileNo: '12740', mobile: '0500000011', nationalId: '1000000011' },
  b: { fullName: 'مريض تجريبي ثان', fileNo: '10581', mobile: '0500000022', nationalId: '' },
  c: { fullName: 'مريض بلا ملف', fileNo: '0', mobile: '0500000033', nationalId: '1000000033' }
});

// جدول مصطنع: خمسة أعمدة (جوال | اسم | ملف | نهاية | بداية) وصف عناوين ثم خمسة صفوف.
function syntheticTable() {
  const width = 860, height = 480, gray = new Uint8Array(width * height);
  let seed = 7; const random = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
  for (let i = 0; i < gray.length; i += 1) gray[i] = 232 + Math.floor(random() * 20);
  const xs = [40, 200, 440, 560, 680, 800], ys = [60, 110, 160, 210, 260, 310, 360];
  const ink = () => 10 + Math.floor(random() * 30);
  for (const y of ys) for (let x = xs[0]; x <= xs[5]; x += 1) for (let k = 0; k < 2; k += 1) gray[(y + k) * width + x] = ink();
  for (const x of xs) for (let y = ys[0]; y <= ys[6]; y += 1) for (let k = 0; k < 2; k += 1) gray[y * width + x + k] = ink();
  const words = [];
  for (let row = 1; row < 6; row += 1) {
    const y = ys[row] + 18;
    words.push({ x: 590, y, w: 60, h: 14, t: `0${row}:00` }, { x: 652, y, w: 22, h: 14, t: 'PM' });
    words.push({ x: 710, y, w: 60, h: 14, t: `0${row}:30` }, { x: 772, y, w: 22, h: 14, t: 'PM' });
    words.push({ x: 60, y, w: 110, h: 14, t: `050000000${row}` });
  }
  return { gray, width, height, words, xs, ys };
}

test('الأوقات تتحول من 12 إلى 24 ساعة دون تغيير الدقائق، وAM/PM المقروءة تُعتمد', () => {
  assert.equal(to24('04:20'), '16:20'); assert.equal(to24('10:05'), '22:05'); assert.equal(to24('12:00'), '12:00'); assert.equal(to24('11:45'), '11:45');
  assert.equal(to24('09:15', 'AM'), '09:15'); assert.equal(to24('11:45', 'PM'), '23:45'); assert.equal(to24('12:10', 'AM'), '00:10'); assert.equal(to24('12:10', 'PM'), '12:10');
  assert.deepEqual(rowTimes('08:00', '08:40', { start: 'PM', end: 'AM' }), { start: '20:00', end: '20:40' }, 'AM مقروءة خطأ: يُصحَّح بالترتيب');
  assert.deepEqual(rowTimes('11:30', '12:10', { start: 'AM', end: 'PM' }), { start: '11:30', end: '12:10' });
  assert.deepEqual(rowTimes('10:00', '12:30', { start: 'AM', end: 'PM' }), { start: '10:00', end: '12:30' });
  assert.deepEqual(rowTimes('09:00', '09:30', { start: 'AM', end: 'AM' }), { start: '09:00', end: '09:30' });
  assert.deepEqual(rowTimes('04:00', '04:20', {}), { start: '16:00', end: '16:20' });
  assert.equal(to24('13:00'), ''); assert.equal(to24('4:20'), ''); assert.equal(to24(''), '');
});

test('القراءة غير الصالحة لا تُعتمد أبدًا مهما تكررت', () => {
  assert.deepEqual(choose(votes({ '0512345': 5 }), 'phone'), { value: '', agreement: 0, count: 0 });
  assert.equal(choose(votes({ '0512345678': 1, '051234567': 4 }), 'phone').value, '0512345678');
  assert.equal(choose(votes({ '04:20PM': 2, '04:2': 1 }), 'time').value, '04:20');
  assert.equal(choose(votes({}), 'time', ['05:00']).value, '05:00');
  assert.equal(choose(votes({ '25:00': 9 }), 'time').value, '');
  assert.equal(VALID.file('0'), true); assert.equal(VALID.file('012'), false); assert.equal(VALID.file('1234567'), false);
  assert.equal(settled(votes({ '12740': 1 }), 'file'), false); assert.equal(settled(votes({ '12740': 2 }), 'file'), true); assert.equal(settled(votes({ '12740': 2, '12749': 2 }), 'file'), false);
});

test('تحديد الصفوف والخانات من خطوط الجدول ومواقع الأوقات', () => {
  const table = syntheticTable(), layout = findLayout(table.gray, table.width, table.height, table.words);
  const data = layout.rows.filter(row => row.tokens.start.length);
  assert.equal(data.length, 5);
  data.forEach((row, index) => {
    assert.equal(row.grid, true);
    assert.ok(row.y0 >= table.ys[index + 1] - 3 && row.y1 <= table.ys[index + 2] + 3, 'حدود الصف داخل خطي الجدول');
    const inside = (box, column) => box[0] >= table.xs[column] && box[2] <= table.xs[column + 1] + 2;
    assert.ok(inside(row.boxes.phone, 0) && inside(row.boxes.name, 1) && inside(row.boxes.file, 2) && inside(row.boxes.end, 3) && inside(row.boxes.start, 4));
    assert.deepEqual(row.tokens.end, [`0${index + 1}:00`]); assert.deepEqual(row.tokens.start, [`0${index + 1}:30`]);
    assert.deepEqual(row.tokens.phone, [`050000000${index + 1}`]); assert.deepEqual(row.meridiem, { start: 'PM', end: 'PM' });
  });
  assert.deepEqual(findLayout(table.gray, table.width, table.height, table.words.slice(0, 3)).rows, []);
});

test('أدوات الصورة: العتبة، خطوط الشبكة، حدود الحبر', () => {
  const table = syntheticTable(), threshold = otsu(table.gray, table.width, 0, 0, table.width, table.height);
  assert.ok(threshold > 30 && threshold < 232);
  const lines = linePositions(table.gray, table.width, [584, 0, 686, table.height], threshold, 0, 2, 0.9);
  assert.equal(lines.length, 7); lines.forEach((line, index) => assert.ok(Math.abs(line - table.ys[index]) <= 2));
  const cell = new Uint8Array(40 * 20).fill(240); for (let y = 6; y < 14; y += 1) for (let x = 10; x < 30; x += 1) cell[y * 40 + x] = 20;
  const ink = inkBox(cell, 40, 20); assert.equal(ink.inkHeight, 8); assert.equal(ink.inkWidth, 20);
  assert.equal(inkBox(new Uint8Array(40 * 20).fill(240), 40, 20), null);
});

test('المطابقة مع القاعدة: الملف والجوال معًا يؤكدان، والقاعدة تصحح خطأ قراءة خانة', () => {
  let result = resolveIdentity(votes({ '12740': 1 }), votes({ '0500000011': 1 }), directory);
  assert.equal(result.status, 'matched'); assert.equal(result.record.name, 'مريض تجريبي أول'); assert.equal(result.record.nationalId, '1000000011');
  // خانتان خاطئتان في الجوال: يُعتمد جوال القاعدة
  result = resolveIdentity(votes({ '12740': 1 }), votes({ '0500000099': 1 }), directory);
  assert.equal(result.status, 'matched'); assert.equal(result.phone, '0500000011');
  // رقم الملف قُرئ بخانة خاطئة لكن الجوال مطابق تمامًا لسجل ملفه قريب: يُصحَّح الملف من القاعدة
  result = resolveIdentity(votes({ '12748': 2 }), votes({ '0500000011': 2 }), directory);
  assert.equal(result.status, 'matched'); assert.equal(result.file, '12740');
  // القراءة الصحيحة موجودة بين الأصوات الأقل: تكفي لأنها تطابق القاعدة بحقلين
  result = resolveIdentity(votes({ '18581': 2, '10581': 1 }), votes({ '0500000022': 1 }), directory);
  assert.equal(result.status, 'matched'); assert.equal(result.file, '10581');
});

test('لا ربط تلقائي بالجوال وحده، والاختلاف الكبير يُعرض على الموظف', () => {
  let result = resolveIdentity(votes({ '12740': 2 }), votes({ '0555555555': 2 }), directory);
  assert.equal(result.status, 'phone-differs'); assert.equal(result.phone, '0555555555'); assert.equal(result.record.phone, '0500000011');
  result = resolveIdentity(votes({ '0': 2 }), votes({ '0500000033': 2 }), directory);
  assert.equal(result.status, 'suggest'); assert.equal(result.file, '');
  result = resolveIdentity(votes({ '99999': 2 }), votes({ '0500000011': 2 }), directory);
  assert.equal(result.status, 'suggest', 'ملف بعيد عن ملف السجل: اقتراح يحتاج تأكيدًا لا مطابقة');
  result = resolveIdentity(votes({ '77777': 2 }), votes({ '0577777777': 2 }), directory);
  assert.equal(result.status, 'new'); assert.equal(result.record, null);
  const twins = buildDirectoryIndex([{ fullName: 'أ ب', fileNo: '5', mobile: '0500000001' }, { fullName: 'ج د', fileNo: '5', mobile: '0500000001' }]);
  assert.equal(resolveIdentity(votes({ '5': 2 }), votes({ '0500000001': 2 }), twins).status, 'new', 'سجلان بنفس الملف: لا مطابقة تلقائية');
});

test('الإضافة تستبعد الموجود في اليوم بالملف أو الهوية فقط، والمكرر داخل الكشف', () => {
  const day = [{ file: '12740', status: 'waiting' }, { file: '', nationalId: '1000000033', status: 'cancel' }];
  const planned = planAdditions([
    { file: '12740', nationalId: '', name: 'x' }, { file: '', nationalId: '1000000033' }, { file: '10581', nationalId: '' }, { file: '10581', nationalId: '' }, { file: '', nationalId: '', phone: '0500000011' }
  ], day);
  assert.deepEqual(planned.map(row => row.exists), [true, true, false, true, false]);
});

test('اقتراح الاسم: أنظف سطر عربي من كلمتين على الأقل', () => {
  assert.equal(bestArabicLine('ؤ | سارة محمد علي 12\n ا'), 'سارة محمد علي');
  assert.equal(bestArabicLine('ا\n12'), '');
});

test('الصفحة والسياسة الأمنية: كل شيء محلي، والحفظ بعقد المزامنة نفسه، ولا رفع للصورة', () => {
  const html = read('schedule-scan.html'), js = read('schedule-scan.js'), toml = read('netlify.toml'), worker = read('service-worker.js'), ui = read('ui-v2.js');
  const csp = /Content-Security-Policy = "([^"]+)"/.exec(toml)[1];
  assert.match(csp, /script-src 'self' 'wasm-unsafe-eval';/); assert.doesNotMatch(csp, /'unsafe-eval'/); assert.match(csp, /connect-src 'self'/);
  assert.match(html, /<script src="\.\/theme-boot\.js"><\/script>/); assert.match(html, /<script src="\.\/assets\/ocr\/tesseract\.min\.js"><\/script>/);
  assert.doesNotMatch(html, /https?:\/\//); assert.doesNotMatch(html, /\son[a-z]+=/);
  assert.doesNotMatch(js, /https?:\/\//); assert.match(js, /workerBlobURL:false/); assert.match(js, /expectedRevision:latest\.revision/);
  // منذ 2026-12-30 (اعتماد المالك): الصورة تُرسل فقط عند تفعيل «قراءة بالذكاء»، وإلى دالة العيادة نفسها لا غير
  assert.doesNotMatch(js, /FormData|\.toBlob\(/); assert.deepEqual(js.match(/request\([A-Z_a-z.]+,\{method:'POST'/g), ["request(AI_API,{method:'POST'"]);
  assert.match(js, /const AI_API='\/api\/schedule-vision'/); assert.match(js, /\(ai\.enabled&&ai\.on\?scanAi:scan\)\(file\)/);
  assert.match(js, /data\.user\?\.role!=='admin'/);
  assert.match(js, /L\('[^']+','[^']+'\)/); assert.match(html, /الصورة تُقرأ داخل هذا الجهاز ولا تُرفع لأي خادم/);
  for (const file of ['./schedule-scan.html', './schedule-scan.css', './schedule-scan.js', './schedule-scan-core.js']) assert.ok(worker.includes(`'${file}'`), file);
  assert.match(worker, /url\.pathname\.startsWith\('\/assets\/ocr\/'\)\)return/); assert.match(worker, /-scan1[^']*'/);
  assert.match(ui, /scanBtn\.id='v2ScanAppt'/); assert.match(ui, /scanBtn\.hidden=reqCenter\.hidden/); assert.match(ui, /T\('قراءة صورة الكشف','Read report image'\)/);
  assert.match(read('appointment-entry.html'), /id="scanLink" href="\.\/schedule-scan\.html"/);
  /* مكان واضح: زر ملوّن ثانٍ في الشريط العلوي، وشريط بعرض الشاشة على الجوال */
  assert.match(ui, /reqBtn\.after\(scanBtn\);scanBtn\.after\(addBtn\);/); assert.match(ui, /scanStrip\.id='v2ScanStrip'/); assert.match(ui, /scanStrip\.hidden=!top\|\|top\.hidden/);
  const skin = read('ui-v2.css'); assert.match(skin, /#v2ScanAppt\.v2-scan-top\{order:-1;min-height:44px/); assert.match(skin, /@media\(max-width:760px\)\{body\.ui-v2 #v2ScanStrip:not\(\[hidden\]\)\{display:flex;align-items:center;gap:12px;min-height:60px/);
});

test('مريض جديد بلا رقم ملف: يُقبل باسمه وجواله، ويُعدّ موجودًا عند تكرار قراءة الكشف، ولا يمسّ قاعدة الإضافة اليدوية', async () => {
  const entry = await import('../appointment-entry-core.js');
  const person = { name: 'مريض تجريبي', file: '', phone: '0500000001', nationalId: '' };
  assert.deepEqual(entry.validatePatient(person).errors, ['file'], 'الإضافة اليدوية ما زالت تشترط الملف أو الهوية');
  assert.equal(entry.validatePatient(person, { allowNoFile: true }).complete, true);
  assert.deepEqual(entry.validatePatient({ ...person, phone: '' }, { allowNoFile: true }).errors, ['phone'], 'الجوال إلزامي للمريض الجديد');
  assert.throws(() => entry.buildAppointment({ patient: person, start: '17:00', duration: 20, procedure: 'x' }), /INCOMPLETE_PATIENT/);
  assert.equal(entry.buildAppointment({ patient: person, start: '17:00', duration: 20, procedure: 'x', allowNoFile: true }).file, '');
  assert.equal(core.plausibleName('مريض تجريبي'), true); assert.equal(core.plausibleName('مريض'), false); assert.equal(core.plausibleName('مريض x12'), false); assert.equal(core.plausibleName('ا ب ج'), false);
  const rows = [{ name: 'مريض تجريبي', file: '', phone: '0500000001', nationalId: '' }];
  assert.equal(core.planAdditions(rows, [])[0].exists, false);
  assert.equal(core.planAdditions(rows, [{ name: 'مريض  تجريبي', file: '', phone: '0500000001' }])[0].exists, true, 'نفس الجوال والاسم بلا ملف = موجود');
  assert.equal(core.planAdditions(rows, [{ name: 'مريض آخر', file: '', phone: '0500000001' }])[0].exists, false, 'الجوال وحده لا يكفي');
  assert.equal(core.planAdditions(rows, [{ name: 'مريض تجريبي', file: '123', phone: '0500000001' }])[0].exists, false, 'لا ربط بسجل له ملف عبر الجوال والاسم');
});

test('مطابقة الوقت: التداخل والخروج عن التسلسل والمدة الطويلة تُعلَّم للمراجعة ولا تُعتمد تلقائيًا', () => {
  const rows = [['16:00', '16:20'], ['16:20', '17:00'], ['16:50', '17:30'], ['17:30', '21:00'], ['15:00', '15:20'], ['21:00', '20:00'], ['21:00', '21:30']].map(([start, end]) => ({ start, end }));
  assert.deepEqual(core.timeChecks(rows), ['', '', 'overlap', 'long', 'order', 'invalid', '']);
  const js = read('schedule-scan.js');
  assert.match(js, /const ready=row=>!row\.exists&&!row\.excluded&&!problems\(row\)\.length&&\(row\.confirmed\|\|\(!aiPending\(row\)&&!row\.timeIssue&&\(row\.status==='matched'\|\|autoNew\(row\)\)\)\);/);
  assert.match(js, /const autoNew=row=>row\.status==='new'&&isNewPatient\(row\)&&!row\.doubt&&plausibleName\(row\.name\);/);
  assert.match(js, /data-act="not-same"/); assert.match(js, /const form=open&&!asking\?/);
});

test('إكمال رقم الملف وتنبيه الاستقبال: نموذج في صفحة الإضافة ورابط من صفحة الإدارة', () => {
  const entry = read('appointment-entry.js'), dash = read('dashboard.js'), ui = read('ui-v2.js');
  assert.match(entry, /data-complete-id=/); assert.match(entry, /async function saveCompletion\(form\)/); assert.match(entry, /await mutateDay\(latest=>\{\n      const current=latest\.patients\.find/);
  assert.match(entry, /pendingComplete=params\.get\('complete'\)==='1'/); assert.match(entry, /conflicting directory/);
  assert.match(dash, /const noFile=\{count:noFileCount,href:`\.\/appointment-entry\.html\?date=/); assert.ok(ui.includes(String.raw`class="v2-al-newpt"`));
});
