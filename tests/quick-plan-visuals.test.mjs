import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { toothEffects, followUps, toothPosition, effectOverlay, effectForProcedure } from '../quick-plan-visuals.js';

const ids = ['implant-surgery', 'implant-prosthetic-abutment', 'implant-crown', 'bone-graft', 'sinus-lift', 'extraction', 'root-canal', 'remove-crown', 'remove-post', 'place-post', 'cleaning-gbt'];
const catalog = ids.map(id => ({ id, status: 'active' }));

test('tooth marks summarise planned procedures per tooth and per arch', () => {
  const map = toothEffects([
    { toothNumber: '16', procedureId: 'root-canal' }, { toothNumber: '16', procedureId: 'ceramic-crown' },
    { toothNumber: 'FULL', procedureId: 'cleaning-gbt' }, { toothNumber: '', procedureId: 'root-canal' }, { toothNumber: '21', procedureId: '' }
  ]);
  assert.deepEqual(map.get('16'), { count: 2, effects: ['rct', 'crown'] });
  assert.deepEqual(map.get('FULL'), { count: 1, effects: ['other'] });
  assert.equal(map.size, 2);
  assert.equal(effectForProcedure('unknown-thing'), 'other');
  assert.match(effectOverlay(['rct', 'crown']), /fx-rct/);
  assert.match(effectOverlay(['crown']), /fx-gold/);
  assert.equal(effectOverlay([]), '');
});

test('tooth positions are right in both numbering systems', () => {
  assert.deepEqual(toothPosition('16', 'fdi'), { known: true, upper: true, wisdom: false, posterior: true });
  assert.deepEqual(toothPosition('38', 'fdi'), { known: true, upper: false, wisdom: true, posterior: true });
  assert.deepEqual(toothPosition('11', 'fdi'), { known: true, upper: true, wisdom: false, posterior: false });
  assert.deepEqual(toothPosition('03', 'universal'), { known: true, upper: true, wisdom: false, posterior: true });
  assert.deepEqual(toothPosition('17', 'universal'), { known: true, upper: false, wisdom: true, posterior: true });
  assert.deepEqual(toothPosition('08', 'universal'), { known: true, upper: true, wisdom: false, posterior: false });
  assert.equal(toothPosition('FULL').known, false);
});

test('implant adds abutment and crown; graft and sinus lift stay optional; nothing is offered twice', () => {
  assert.deepEqual(followUps('implant-surgery', '16', catalog, [], 'fdi'), { auto: ['implant-prosthetic-abutment', 'implant-crown'], optional: ['bone-graft', 'sinus-lift'] });
  assert.deepEqual(followUps('implant-surgery', '46', catalog, [], 'fdi').optional, ['bone-graft']);
  assert.deepEqual(followUps('implant-surgery', '16', catalog, [{ toothNumber: '16', procedureId: 'implant-crown' }], 'fdi').auto, ['implant-prosthetic-abutment']);
  assert.deepEqual(followUps('implant-surgery', '16', catalog.filter(item => item.id !== 'implant-crown'), [], 'fdi').auto, ['implant-prosthetic-abutment']);
  assert.deepEqual(followUps('extraction', '46', catalog, [], 'fdi'), { auto: [], optional: ['implant-surgery'] });
  assert.deepEqual(followUps('extraction', '48', catalog, [], 'fdi'), { auto: [], optional: [] });
  assert.deepEqual(followUps('root-canal', '36', catalog, [], 'fdi'), { auto: [], optional: ['remove-crown', 'remove-post', 'place-post'] });
  assert.deepEqual(followUps('implant-surgery', 'FULL', catalog, [], 'fdi'), { auto: [], optional: [] });
  assert.deepEqual(followUps('cleaning-gbt', 'FULL', catalog, [], 'fdi'), { auto: [], optional: [] });
});

test('quick-plan page wires marks, arch buttons and follow-up chips without touching the saved format', async () => {
  const script = await readFile(new URL('../quick-plan.js', import.meta.url), 'utf8');
  assert.match(script, /import \{ toothEffects, followUps, jawScopeProcedures, effectOverlay \} from '\.\/quick-plan-visuals\.js';/);
  assert.match(script, /data-tooth-pick="\$\{scope\}"/);
  assert.match(script, /function addProcedureToTooth\(procedureId,tooth\)/);
  assert.match(script, /renderProcedureCounts\(\);renderToothPicker\(\);/);
  assert.match(script, /followUpOffer=next\.optional\.length\?\{tooth,optional:next\.optional\}:null;/);
  assert.match(script, /if\(followUpOffer&&followUpOffer\.tooth!==selectedTooth\)\{followUpOffer=null;renderFollowUps\(\)\}/);
  assert.doesNotMatch(script, /fetch\([^)]*quick-plan-visuals/);
  const worker = await readFile(new URL('../service-worker.js', import.meta.url), 'utf8');
  assert.match(worker, /'\.\/quick-plan-visuals\.js'/);
});
