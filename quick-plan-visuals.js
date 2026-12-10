// Visual helpers for the quick-plan tooth chart. Pure functions only: nothing
// here reads or writes patient data, so the saved plan format is unchanged.
import { allowsJawScope, isJawScope } from './quick-plan-core.js';

const EFFECT_BY_PROCEDURE = {
  'cosmetic-filling': 'fill', 'post-rct-filling': 'fill',
  'root-canal': 'rct', 'root-canal-retreatment': 'rerct',
  'place-post': 'post',
  'ceramic-crown': 'crown', 'implant-crown': 'crown', 'recement-crown': 'crown', 'temporary': 'temp', 'implant-temporary': 'temp',
  'ceramic-veneer': 'veneer',
  'extraction': 'ext',
  'implant-surgery': 'implant'
};
export const effectForProcedure = procedureId => EFFECT_BY_PROCEDURE[String(procedureId || '')] || 'other';

// tooth (or jaw scope) -> { count, effects[] } for every entry that has a tooth and a procedure.
export function toothEffects(items = []) {
  const map = new Map();
  for (const item of items) {
    const tooth = String(item?.toothNumber || '');
    if (!tooth || !item?.procedureId) continue;
    const entry = map.get(tooth) || { count: 0, effects: [] };
    entry.count += 1;
    const effect = effectForProcedure(item.procedureId);
    if (!entry.effects.includes(effect)) entry.effects.push(effect);
    map.set(tooth, entry);
  }
  return map;
}

const UNIVERSAL_WISDOM = new Set(['01', '16', '17', '32']);
export function toothPosition(tooth, numberingSystem = 'universal') {
  const raw = String(tooth || '');
  if (isJawScope(raw) || !/^\d{2}$/.test(raw)) return { known: false, upper: false, wisdom: false, posterior: false };
  if (numberingSystem === 'fdi') {
    const quadrant = Number(raw[0]), position = Number(raw[1]);
    return { known: true, upper: quadrant <= 2, wisdom: position === 8, posterior: position >= 4 };
  }
  const number = Number(raw), fromMidline = number <= 16 ? (number <= 8 ? 9 - number : number - 8) : (number <= 24 ? 25 - number : number - 24);
  return { known: true, upper: number <= 16, wisdom: UNIVERSAL_WISDOM.has(raw), posterior: fromMidline >= 4 };
}

// What usually comes with a procedure. `auto` entries are added with it; `optional`
// entries are only offered as one-tap chips and add nothing when ignored.
export function followUps(procedureId, tooth, catalog = [], items = [], numberingSystem = 'universal') {
  const available = new Set(catalog.filter(entry => entry && entry.status !== 'inactive').map(entry => entry.id));
  const onTooth = new Set(items.filter(item => String(item?.toothNumber || '') === String(tooth)).map(item => item.procedureId));
  const usable = ids => ids.filter(id => available.has(id) && !onTooth.has(id));
  const position = toothPosition(tooth, numberingSystem);
  if (!position.known) return { auto: [], optional: [] };
  if (procedureId === 'implant-surgery') {
    return { auto: usable(['implant-prosthetic-abutment', 'implant-crown']), optional: usable(position.upper && position.posterior ? ['bone-graft', 'sinus-lift'] : ['bone-graft']) };
  }
  if (procedureId === 'extraction') return { auto: [], optional: position.wisdom ? [] : usable(['implant-surgery']) };
  if (procedureId === 'root-canal' || procedureId === 'root-canal-retreatment') return { auto: [], optional: usable(['remove-crown', 'remove-post', 'place-post']) };
  return { auto: [], optional: [] };
}

export const jawScopeProcedures = (catalog = []) => catalog.filter(entry => allowsJawScope(entry?.id));

// Small overlay drawn on top of the tooth icon (viewBox 0 0 40 64, crown on top).
export function effectOverlay(effects = []) {
  const has = effect => effects.includes(effect);
  const parts = [];
  if (has('implant')) parts.push('<g class="fx fx-implant"><rect x="15" y="30" width="10" height="5" rx="1.5"/><path d="M16 36h8l-1 6h-6zM17 43h6l-1 6h-4zM18 50h4l-2 10z"/></g>');
  if (has('rct') || has('rerct')) parts.push(`<path class="fx ${has('rerct') ? 'fx-rerct' : 'fx-rct'}" d="M20 30V58"/>`);
  if (has('post')) parts.push('<rect class="fx fx-post" x="18" y="26" width="4" height="20" rx="1.5"/>');
  if (has('fill')) parts.push('<ellipse class="fx fx-fill" cx="20" cy="17" rx="7" ry="5"/>');
  if (has('crown') || has('veneer') || has('temp')) parts.push(`<path class="fx ${has('temp') && !has('crown') && !has('veneer') ? 'fx-temp' : 'fx-gold'}" d="M6 12C9 4 31 4 34 12C34 21 31 30 27 35H13C9 30 6 21 6 12Z"/>`);
  if (has('ext')) parts.push('<path class="fx fx-ext" d="M7 8L33 56M33 8L7 56"/>');
  return parts.length ? `<svg class="tooth-fx" viewBox="0 0 40 64" focusable="false" aria-hidden="true">${parts.join('')}</svg>` : '';
}
