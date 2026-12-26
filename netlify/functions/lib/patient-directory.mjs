import { createHash } from 'node:crypto';
import { getStore } from '@netlify/blobs';
import { normalizePatientFile, normalizePatientNationalId, normalizePatientPhone, patientIdentityKeys } from './patient-identity.mjs';

const DIRECTORY_STORE = 'clinic-patient-directory';
const DIRECTORY_KEY = 'registry/global';
const MAX_RECORDS = 10000;
const MAX_RECENT_APPOINTMENTS = 24;
const cleanText = (value, max = 120) => String(value ?? '').trim().replace(/\s+/g, ' ').slice(0, max);
const literalPatientName = value => cleanText(String(value ?? '')
  .normalize('NFC')
  .replace(/[\u200b-\u200f\u202a-\u202e\u2060\ufeff]/g, '')
  .replace(/\s*([،,])\s*/g, ' '), 120);
const hash = value => createHash('sha256').update(String(value)).digest('hex');
const directoryStore = () => getStore({ name: DIRECTORY_STORE, consistency: 'strong' });

export const directoryPatient = value => ({
  id: cleanText(value?.id ?? value?.sourcePatientId, 100),
  fullName: literalPatientName(value?.fullName ?? value?.name),
  fileNo: normalizePatientFile(value?.fileNo ?? value?.file),
  mobile: normalizePatientPhone(value?.mobile ?? value?.phone),
  nationalId: normalizePatientNationalId(value?.nationalId),
  phoneRelationship: ['father','mother','spouse','sibling','child','guardian','other'].includes(value?.phoneRelationship) ? value.phoneRelationship : '',
  adminNotes: cleanText(value?.adminNotes ?? value?.adminNote ?? value?.notes ?? value?.note, 1600),
  notesReviewed: Boolean(value?.notesReviewed)
});

const aliasesFor = value => patientIdentityKeys({
  file: value?.fileNo ?? value?.file,
  phone: value?.mobile ?? value?.phone,
  nationalId: value?.nationalId
});

const strongAliasesFor = value => aliasesFor(value).filter(alias => alias.startsWith('file:') || alias.startsWith('national:'));
const phoneAliasFor = value => { const phone=normalizePatientPhone(value?.mobile ?? value?.phone); return phone ? `phone:${phone}` : ''; };
const activeNotePattern = /(⚠|يحتاج\s*مراجعة|تعارض|نفس\s*الجوال|مفقود|ناقص|بدون\s*(?:رقم|جوال|ملف)|تصحيح\s*مطلوب)/i;
const mergeNotes = (current, incoming) => {
  const lines = [...new Set([current, incoming].flatMap(value => cleanText(value, 1600).split(/\s*\|\s*|\r?\n/)).map(value => value.trim()).filter(Boolean))];
  return lines.join(' | ').slice(0, 1600);
};
const identityConflict = (record = {}, patient = {}) => Boolean(
  (record.fileNo && patient.fileNo && normalizePatientFile(record.fileNo) !== normalizePatientFile(patient.fileNo)) ||
  (record.nationalId && patient.nationalId && record.nationalId !== patient.nationalId)
);
const normalizedName = value => literalPatientName(value).toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[ًٌٍَُِّْـ]/g, '');
const namesCompatible = (left, right) => {
  const a = normalizedName(left), b = normalizedName(right);
  if (!a || !b) return false;
  if (a === b) return true;
  const [shorter, longer] = a.split(/\s+/).length <= b.split(/\s+/).length ? [a.split(/\s+/), b.split(/\s+/)] : [b.split(/\s+/), a.split(/\s+/)];
  return shorter.every((part, index) => part === longer[index]);
};
const correctionAllowsName = (record, incoming, suppliedAliases = []) => Array.isArray(record?.nameCorrections) && record.nameCorrections.some(correction =>
  namesCompatible(correction.from, incoming) && namesCompatible(correction.to, record.authoritativeFullName || record.fullName) &&
  suppliedAliases.some(alias => [...(correction.fromAliases || []), ...(correction.toAliases || [])].includes(alias)));
const safeNameLink = (record, incoming, suppliedAliases = []) => !literalPatientName(incoming) ||
  [record?.fullName, record?.authoritativeFullName].filter(Boolean).every(name => namesCompatible(name, incoming) || correctionAllowsName(record, incoming, suppliedAliases));
const ownerCache = new WeakMap();
const aliasOwners = records => {
  if (ownerCache.has(records)) return ownerCache.get(records);
  const owners = new Map();
  Object.entries(records).forEach(([canonical, record]) => {
    for (const alias of [...new Set([...aliasesFor(record), ...(record.aliases || [])])]) {
      if (!/^(file|national):/.test(alias)) continue;
      const linked = owners.get(alias) || new Set(); linked.add(canonical); owners.set(alias, linked);
    }
  });
  ownerCache.set(records, owners);
  return owners;
};
const phoneOwners = records => {
  const owners = new Map();
  Object.entries(records).forEach(([canonical, record]) => { const alias = phoneAliasFor(record); if (alias && !owners.has(alias)) owners.set(alias, canonical); });
  return owners;
};
export const validateDirectoryCorrection = (registry = {}, lookupAliases = [], value = {}) => {
  const records = registry.records || {}, aliases = registry.aliases || {};
  const requested = [...new Set([...(lookupAliases || []).filter(alias => /^(file|national):/.test(alias)), ...strongAliasesFor(directoryPatient(value))])];
  const owners = aliasOwners(records);
  const linked = new Set(requested.flatMap(alias => [...(owners.get(alias) || []), ...(aliases[alias] && records[aliases[alias]] ? [aliases[alias]] : [])]));
  if (linked.size > 1 || requested.some(alias => (owners.get(alias)?.size || 0) > 1)) return { valid: false, reason: 'identity_conflict' };
  const canonical = [...linked][0] || hash(requested[0] || 'manual:pending');
  const existing = records[canonical] || {};
  if ([...(existing.aliases || []), ...aliasesFor(directoryPatient(value)), ...requested].some(alias => /^(file|national):/.test(alias) && aliases[alias] && aliases[alias] !== canonical)) return { valid: false, reason: 'identity_conflict' };
  return { valid: true, canonical };
};
const reviewFlagsFor = (value = {}, options = {}) => {
  const patient = directoryPatient(value);
  const flags = [];
  if (patient.fullName.split(/\s+/).filter(Boolean).length < 2) flags.push('full_name_required');
  if (!patient.fileNo && !patient.nationalId) flags.push('missing_file');
  if (!/^05\d{8}$/.test(patient.mobile) && (patient.mobile || !patient.nationalId)) flags.push('missing_phone');
  if (options.sharedPhone) flags.push('shared_phone');
  if (!patient.notesReviewed && patient.adminNotes && activeNotePattern.test(patient.adminNotes)) flags.push('note_review');
  return [...new Set(flags)];
};

const resolveCanonical = (records, aliases, patient, owners = aliasOwners(records), phones = phoneOwners(records)) => {
  const strongAliases = strongAliasesFor(patient);
  const phoneAlias = phoneAliasFor(patient);
  const sharedPhone = phoneAlias ? phones.get(phoneAlias) || aliases[phoneAlias] || '' : '';
  if (strongAliases.some(alias => (owners.get(alias)?.size || 0) > 1)) return { conflict: true, canonical: '', sharedPhoneCanonical: '' };
  const strongLinked = [...new Set(strongAliases.flatMap(alias => [...(owners.get(alias) || []), ...(aliases[alias] && records[aliases[alias]] ? [aliases[alias]] : [])]))];
  if (strongLinked.length > 1) return { conflict: true, canonical: '', sharedPhoneCanonical: '' };
  if (strongLinked.length === 1) {
    const canonical = strongLinked[0];
    const phoneCanonical = sharedPhone || (phoneAlias ? aliases[phoneAlias] : '');
    if (identityConflict(records[canonical], patient) || !safeNameLink(records[canonical], patient.fullName, strongAliases)) return { conflict: true, nameConflict: !safeNameLink(records[canonical], patient.fullName, strongAliases), canonical: '', sharedPhoneCanonical: '' };
    return { conflict: false, canonical, sharedPhoneCanonical: phoneCanonical && phoneCanonical !== canonical ? phoneCanonical : '' };
  }
  const phoneCanonical = sharedPhone || (phoneAlias ? aliases[phoneAlias] : '');
  const seed = strongAliases[0] || '';
  return { conflict: false, canonical: seed ? hash(seed) : '', sharedPhoneCanonical: phoneCanonical || '' };
};

const nameScore = value => {
  const name = cleanText(value, 120);
  return name ? name.split(/\s+/).filter(Boolean).length * 1000 + name.length : 0;
};

// Imports are not explicit corrections. A file number cannot authorize a rename.
const authoritativeImportName = (current, incoming, { matchedByFile = false, locked = false } = {}) => {
  const oldValue = cleanText(current, 120);
  const nextValue = cleanText(incoming, 120);
  const completeIncoming = nextValue.split(/\s+/).filter(Boolean).length >= 2;
  if (!locked && matchedByFile && completeIncoming && namesCompatible(oldValue, nextValue) && nameScore(nextValue) >= nameScore(oldValue)) return nextValue;
  return preferValue(oldValue, nextValue, { name: true, locked });
};
const authoritativeImportField = (current, incoming, { matchedByFile = false, valid = true } = {}) => {
  const oldValue = cleanText(current, 80);
  const nextValue = cleanText(incoming, 80);
  if (!nextValue || !valid) return oldValue;
  return matchedByFile ? nextValue : (oldValue || nextValue);
};
const nameForRoutineUpdate = (existing = {}, incoming = '') => literalPatientName(existing.authoritativeFullName) || preferValue(existing.fullName, literalPatientName(incoming), {
  name: true,
  locked: Array.isArray(existing.lockedFields) && existing.lockedFields.includes('fullName') || Boolean(existing.importedAt)
});

export function resolveDirectoryPatient(registry = {}, value = {}) {
  const records = registry?.records && typeof registry.records === 'object' ? registry.records : {};
  const aliases = registry?.aliases && typeof registry.aliases === 'object' ? registry.aliases : {};
  const patient = directoryPatient(value);
  const owners = aliasOwners(records);
  const identityAliases = aliasesFor(patient);
  const strongCanonicals = [...new Set(identityAliases
    .filter(alias => alias.startsWith('file:') || alias.startsWith('national:'))
    .map(alias => aliases[alias])
    .filter(canonical => canonical && records[canonical]))];

  // File number and national ID are authoritative. A conflict between them
  // must be corrected by administration instead of guessing a patient.
  if (strongCanonicals.length === 1) {
    const record=records[strongCanonicals[0]];
    if (record.dataQualityFlags?.some(flag => flag === 'name_conflict' || flag === 'identity_conflict')) return null;
    if (identityAliases.filter(alias => /^(file|national):/.test(alias)).some(alias =>
      (owners.get(alias)?.size || 0) > 1 || (owners.get(alias)?.size === 1 && !owners.get(alias).has(strongCanonicals[0])))) return null;
    if (identityAliases.filter(alias => /^(file|national):/.test(alias)).some(alias => {
      const current = strongAliasesFor(record).includes(alias);
      const corrected = record.nameCorrections?.some(correction => correction.fromAliases?.includes(alias) || correction.toAliases?.includes(alias));
      return aliases[alias] === strongCanonicals[0] && !current && !corrected;
    })) return null;
    if (patient.nationalId && record.nationalId && patient.nationalId !== record.nationalId) return null;
    if (patient.fileNo && record.fileNo && patient.fileNo !== normalizePatientFile(record.fileNo) && aliases[`file:${patient.fileNo}`] !== strongCanonicals[0]) return null;
    if (!safeNameLink(record, patient.fullName, strongAliasesFor(patient))) return null;
    return record;
  }
  if (strongCanonicals.length > 1) return null;

  return null;
}

export const enrichPatientFromDirectory = (registry = {}, value = {}) => {
  const match = resolveDirectoryPatient(registry, value);
  if (!match || !safeNameLink(match, value?.name || value?.fullName, strongAliasesFor(value))) return { ...value };
  const resolvedName = literalPatientName(match.authoritativeFullName || match.fullName);
  return {
    ...value,
    name: resolvedName || value?.name || value?.fullName || '',
    fullName: resolvedName || value?.fullName || value?.name || '',
    file: match.fileNo || value?.file || value?.fileNo || '',
    fileNo: match.fileNo || value?.fileNo || value?.file || '',
    phone: match.mobile || value?.phone || value?.mobile || '',
    mobile: match.mobile || value?.mobile || value?.phone || '',
    nationalId: match.nationalId || value?.nationalId || '',
    phoneRelationship: match.phoneRelationship ?? value?.phoneRelationship ?? ''
  };
};

const preferValue = (current, incoming, { force = false, locked = false, name = false } = {}) => {
  const oldValue = cleanText(current, name ? 120 : 80);
  const nextValue = cleanText(incoming, name ? 120 : 80);
  if (!nextValue) return oldValue;
  if (force) return nextValue;
  if (locked && oldValue) return oldValue;
  if (!oldValue) return nextValue;
  if (name && namesCompatible(oldValue, nextValue) && nameScore(nextValue) > nameScore(oldValue)) return nextValue;
  return oldValue;
};

const appointmentSnapshot = (patient, meta = {}) => ({
  key: `${cleanText(meta.clinicId, 20)}|${cleanText(meta.date, 10)}|${cleanText(patient.id, 100)}`,
  clinicId: cleanText(meta.clinicId, 20),
  date: cleanText(meta.date, 10),
  patientId: cleanText(patient.id, 100),
  start: cleanText(patient.start, 8),
  end: cleanText(patient.end, 8),
  status: cleanText(patient.status, 30),
  procedure: cleanText(patient.procedure, 180),
  treatmentPlanStatus: cleanText(patient.treatmentPlanStatus, 30),
  paymentRequired: Boolean(patient.paymentRequired),
  paymentCompletedAt: Number(patient.paymentCompletedAt || 0),
  updatedAt: Number(meta.updatedAt || Date.now())
});

const mergeRecords = (target = {}, source = {}) => ({
  ...source,
  ...target,
  fullName: preferValue(target.fullName, source.fullName, { name: true, locked: target.lockedFields?.includes('fullName') }),
  fileNo: preferValue(target.fileNo, source.fileNo, { locked: target.lockedFields?.includes('fileNo') }),
  mobile: preferValue(target.mobile, source.mobile, { locked: target.lockedFields?.includes('mobile') }),
  nationalId: preferValue(target.nationalId, source.nationalId, { locked: target.lockedFields?.includes('nationalId') }),
  aliases: [...new Set([...(target.aliases || []), ...(source.aliases || [])])],
  clinicIds: [...new Set([...(target.clinicIds || []), ...(source.clinicIds || [])])],
  lockedFields: [...new Set([...(target.lockedFields || []), ...(source.lockedFields || [])])],
  adminNotes: mergeNotes(target.adminNotes, source.adminNotes),
  dataQualityFlags: [...new Set([...(target.dataQualityFlags || []), ...(source.dataQualityFlags || [])])],
  reviewRequired: Boolean(target.reviewRequired || source.reviewRequired),
  recentAppointments: [...(target.recentAppointments || []), ...(source.recentAppointments || [])]
    .sort((a, b) => `${b.date || ''} ${b.start || ''}`.localeCompare(`${a.date || ''} ${a.start || ''}`))
    .filter((item, index, array) => array.findIndex(entry => entry.key === item.key) === index)
    .slice(0, MAX_RECENT_APPOINTMENTS),
  firstSeenAt: Math.min(...[target.firstSeenAt, source.firstSeenAt].map(Number).filter(value => value > 0), Date.now()),
  updatedAt: Math.max(Number(target.updatedAt || 0), Number(source.updatedAt || 0))
});

const authoritativeNameRecord = records => [...records].sort((left, right) => {
  const leftTrusted = Number(Boolean(left?.authoritativeFullName)) * 4 + Number(Boolean(left?.correctedAt)) * 2 + Number(Boolean(left?.importedAt));
  const rightTrusted = Number(Boolean(right?.authoritativeFullName)) * 4 + Number(Boolean(right?.correctedAt)) * 2 + Number(Boolean(right?.importedAt));
  if (rightTrusted !== leftTrusted) return rightTrusted - leftTrusted;
  const complete = value => cleanText(value, 120).split(/\s+/).filter(Boolean).length >= 2 ? 1 : 0;
  const completeDifference = complete(right?.authoritativeFullName || right?.fullName) - complete(left?.authoritativeFullName || left?.fullName);
  if (completeDifference) return completeDifference;
  const leftVerified = Number(left?.correctedAt || left?.importedAt || 0);
  const rightVerified = Number(right?.correctedAt || right?.importedAt || 0);
  if (rightVerified !== leftVerified) return rightVerified - leftVerified;
  return nameScore(right?.authoritativeFullName || right?.fullName) - nameScore(left?.authoritativeFullName || left?.fullName) || Number(right?.updatedAt || 0) - Number(left?.updatedAt || 0);
})[0] || {};

// File number is the authoritative patient key. This repairs legacy duplicate
// records and replaces an incomplete name with the complete or explicitly
// corrected name without ever merging patients by a shared phone or name alone.
export function reconcileDirectorySnapshot(registry = {}, meta = {}) {
  const records = { ...(registry.records || {}) };
  const aliases = { ...(registry.aliases || {}) };
  const groups = new Map();
  Object.entries(records).forEach(([canonical, record]) => {
    const fileNo = normalizePatientFile(record?.fileNo);
    if (!fileNo || /^0+$/.test(fileNo)) return;
    const entries = groups.get(fileNo) || [];
    entries.push({ canonical, record });
    groups.set(fileNo, entries);
  });
  const now = Number(meta.now || Date.now());
  let filesReviewed = 0, duplicateRecordsMerged = 0, correctedNames = 0;
  let trustedMetadataChanged = false;
  const correctedFiles = [];

  groups.forEach((entries, fileNo) => {
    filesReviewed += 1;
    const nationalIds=new Set(entries.map(entry=>normalizePatientNationalId(entry.record?.nationalId)).filter(Boolean));
    const nameConflict = entries.some((entry, index) => entries.slice(index + 1).some(other =>
      !namesCompatible(entry.record?.fullName, other.record?.fullName) &&
      !correctionAllowsName(entry.record, other.record?.fullName, strongAliasesFor(other.record)) && !correctionAllowsName(other.record, entry.record?.fullName, strongAliasesFor(entry.record)))) ||
      entries.some(entry => entry.record?.authoritativeFullName && !safeNameLink({ ...entry.record, fullName: entry.record.authoritativeFullName }, entry.record.fullName, strongAliasesFor(entry.record)));
    if(nationalIds.size>1 || nameConflict){
      entries.forEach(({canonical,record})=>{
        const conflictFlags = [...(nationalIds.size > 1 ? ['identity_conflict'] : []), ...(nameConflict ? ['name_conflict'] : [])];
        if(conflictFlags.some(flag=>!record.dataQualityFlags?.includes(flag)))trustedMetadataChanged=true;
        records[canonical]={...record,reviewRequired:true,dataQualityFlags:[...new Set([...(record.dataQualityFlags||[]),...conflictFlags])]};
      });
      return;
    }
    const fileAlias = aliasesFor({ fileNo }).find(alias => alias.startsWith('file:')) || '';
    const linkedCanonical = fileAlias ? aliases[fileAlias] : '';
    const target = entries.find(entry => entry.canonical === linkedCanonical) || [...entries].sort((left, right) => Number(right.record?.correctedAt || right.record?.importedAt || right.record?.updatedAt || 0) - Number(left.record?.correctedAt || left.record?.importedAt || left.record?.updatedAt || 0))[0];
    if (!target) return;
    const authority = authoritativeNameRecord(entries.map(entry => entry.record));
    const authoritativeName = literalPatientName(authority.authoritativeFullName || authority.fullName);
    const trustedName = literalPatientName(authority.authoritativeFullName || ((authority.correctedAt || authority.importedAt) ? authority.fullName : ''));
    const distinctNames = [...new Set(entries.map(entry => normalizedName(entry.record?.fullName)).filter(Boolean))];
    const entryCorrections = authoritativeName
      ? entries.filter(entry => literalPatientName(entry.record?.fullName) !== authoritativeName).length
      : 0;
    let merged = { ...target.record };
    entries.forEach(entry => { if (entry.canonical !== target.canonical) merged = mergeRecords(merged, entry.record); });
    correctedNames += entryCorrections;
    if (entries.length > 1 || distinctNames.length > 1 || entryCorrections > 0) correctedFiles.push(fileNo);
    if (trustedName && (
      literalPatientName(target.record?.authoritativeFullName) !== trustedName ||
      !Array.isArray(target.record?.lockedFields) || !target.record.lockedFields.includes('fullName') ||
      normalizePatientFile(target.record?.fileNo) !== String(target.record?.fileNo || '')
    )) trustedMetadataChanged = true;
    duplicateRecordsMerged += Math.max(0, entries.length - 1);
    merged = {
      ...merged,
      canonical: target.canonical,
      fileNo,
      fullName: authoritativeName || cleanText(merged.fullName, 120),
      authoritativeFullName: trustedName,
      nameVerifiedAt: Number(authority.nameVerifiedAt || authority.correctedAt || authority.importedAt || 0),
      nameVerificationSource: cleanText(authority.nameVerificationSource || (authority.correctedAt ? 'admin_correction' : authority.importedAt ? 'file_import' : ''), 40),
      aliases: [...new Set([...(merged.aliases || []), ...entries.flatMap(entry => entry.record?.aliases || []), ...(fileAlias ? [fileAlias] : [])])],
      lockedFields: authoritativeName && (authority.authoritativeFullName || authority.correctedAt || authority.importedAt)
        ? [...new Set([...(merged.lockedFields || []), 'fullName'])]
        : [...new Set(merged.lockedFields || [])],
      updatedAt: Math.max(Number(merged.updatedAt || 0), entries.length > 1 || distinctNames.length > 1 ? now : 0),
      updatedBy: entries.length > 1 || distinctNames.length > 1 ? cleanText(meta.actor || 'name-reconciliation', 120) : merged.updatedBy
    };
    merged.dataQualityFlags = reviewFlagsFor({ ...merged, notesReviewed: Boolean(merged.notesReviewedAt) });
    merged.reviewRequired = merged.dataQualityFlags.length > 0;
    records[target.canonical] = merged;
    entries.forEach(entry => {
      if (entry.canonical === target.canonical) return;
      delete records[entry.canonical];
      Object.keys(aliases).forEach(alias => { if (aliases[alias] === entry.canonical) aliases[alias] = target.canonical; });
    });
    merged.aliases.forEach(alias => {
      if (alias.startsWith('phone:') && aliases[alias] && aliases[alias] !== target.canonical) return;
      aliases[alias] = target.canonical;
    });
    if (fileAlias) aliases[fileAlias] = target.canonical;
  });

  const changed = duplicateRecordsMerged > 0 || correctedNames > 0 || trustedMetadataChanged;
  return {
    registry: { records, aliases, revision: Number(registry.revision || 0) + (changed ? 1 : 0), updatedAt: changed ? now : Number(registry.updatedAt || 0) },
    changed,
    filesReviewed,
    duplicateRecordsMerged,
    correctedNames,
    correctedFiles: correctedFiles.slice(0, 100)
  };
}

export async function reconcilePatientDirectoryNames(meta = {}) {
  const store = directoryStore();
  const { registry, etag } = await readRegistrySnapshot(store);
  const result = reconcileDirectorySnapshot(registry, meta);
  if (result.changed) {
    const saved = await saveRegistrySnapshot(store, result.registry, etag);
    if (!saved.modified) {
      if (Number(meta._casAttempt || 0) >= 2) throw new Error('Directory revision conflict');
      return reconcilePatientDirectoryNames({ ...meta, _casAttempt: Number(meta._casAttempt || 0) + 1 });
    }
  }
  return result;
}

export async function getPatientDirectory() {
  return await directoryStore().get(DIRECTORY_KEY, { type: 'json', consistency: 'strong' }) || { records: {}, aliases: {}, revision: 0, updatedAt: 0 };
}

const readRegistrySnapshot = async store => {
  const snapshot = await store.getWithMetadata(DIRECTORY_KEY, { type: 'json', consistency: 'strong' });
  return { registry: snapshot?.data || { records: {}, aliases: {}, revision: 0, updatedAt: 0 }, etag: snapshot?.etag || null };
};
const saveRegistrySnapshot = (store, registry, etag) => store.setJSON(DIRECTORY_KEY, registry,
  etag ? { onlyIfMatch: etag } : { onlyIfNew: true });

// The image-import path may add approved identities, but it must never enrich,
// rename, evict, or merge an existing Patient Master record from OCR alone.
export async function insertApprovedPatientDirectory(values, meta = {}) {
  const list = Array.isArray(values) ? values : [];
  if (!list.length) return { changed: false, inserted: 0 };
  const store = meta.store || directoryStore();
  const { registry, etag } = await readRegistrySnapshot(store);
  if (!Number.isInteger(meta.expectedRevision) || meta.expectedRevision !== Number(registry.revision || 0)) {
    throw new Error('Directory revision conflict');
  }
  const records = { ...(registry.records || {}) };
  const aliases = { ...(registry.aliases || {}) };
  const now = Number(meta.updatedAt || Date.now());
  if (Object.keys(records).length + list.length > MAX_RECORDS) throw new Error('Directory capacity reached');
  for (const source of list) {
    const patient = directoryPatient(source);
    const file = normalizePatientFile(patient.fileNo);
    const mobile = normalizePatientPhone(patient.mobile);
    if (!file || !/^05\d{8}$/.test(mobile) || patient.fullName.split(/\s+/).length < 2) throw new Error('Approved identity incomplete');
    const keys = [`file:${file}`, `phone:${mobile}`];
    if (keys.some(key => aliases[key]) || Object.values(records).some(record =>
      normalizePatientFile(record.fileNo) === file || normalizePatientPhone(record.mobile) === mobile)) {
      throw new Error('Identity appeared in Patient Master after preview');
    }
    const canonical = hash(`file:${file}`);
    if (records[canonical]) throw new Error('Canonical identity already exists');
    const record = {
      canonical, id: patient.id, fullName: patient.fullName, fileNo: file, mobile,
      nationalId: '', aliases: keys, clinicIds: meta.clinicId ? [cleanText(meta.clinicId, 20)] : [],
      latestClinicId: cleanText(meta.clinicId, 20), latestPatientId: patient.id,
      firstSeenAt: now, lastSeenAt: now, updatedAt: now, importedAt: now,
      updatedBy: cleanText(meta.actor, 120), dataQualityFlags: [], reviewRequired: false
    };
    records[canonical] = record;
    keys.forEach(key => { aliases[key] = canonical; });
  }
  const next = { ...registry, records, aliases, revision: Number(registry.revision || 0) + 1, updatedAt: now };
  const saved = await saveRegistrySnapshot(store, next, etag);
  if (!saved.modified) throw new Error('Directory revision conflict');
  return { changed: true, inserted: list.length, revision: next.revision };
}

export async function upsertPatientDirectory(patients, meta = {}) {
  const list = Array.isArray(patients) ? patients : [];
  if (!list.length) return { changed: false, revision: 0 };
  const store = directoryStore();
  const { registry, etag } = await readRegistrySnapshot(store);
  const records = { ...(registry.records || {}) };
  const aliases = { ...(registry.aliases || {}) };
  const owners = aliasOwners(records), phones = phoneOwners(records);
  const batchUpdatedAt = Number(meta.updatedAt || Date.now());
  let changed = false;

  for (const source of list) {
    const patient = directoryPatient(source);
    const incomingAliases = aliasesFor(patient);
    if (!incomingAliases.length) continue;
    const resolution = resolveCanonical(records, aliases, patient, owners, phones);
    if (resolution.conflict || !resolution.canonical) continue;
    const canonical = resolution.canonical;
    const existing = records[canonical] || {};
    const lockedFields = Array.isArray(existing.lockedFields) ? existing.lockedFields : [];
    const sourceUpdatedAt = Math.max(
      Number(source.recordUpdatedAt || 0), Number(source.adminUpdatedAt || 0), Number(source.statusUpdatedAt || 0),
      Number(source.treatmentPlanUpdatedAt || 0), Number(source.paymentRequestedAt || 0), Number(source.paymentAcknowledgedAt || 0),
      Number(source.paymentCompletedAt || 0), Number(source.completedAt || 0), Number(source.actualStartedAt || 0)
    );
    const recordUpdatedAt = sourceUpdatedAt || Number(existing.updatedAt || 0) || batchUpdatedAt;
    const clinicId = cleanText(meta.clinicId ?? source.clinicId, 20);
    const date = cleanText(meta.date ?? source.date, 10);
    const snapshot = date && clinicId ? appointmentSnapshot(source, { ...meta, clinicId, date, updatedAt: recordUpdatedAt }) : null;
    const recentAppointments = snapshot
      ? [snapshot, ...(existing.recentAppointments || []).filter(item => item.key !== snapshot.key)].slice(0, MAX_RECENT_APPOINTMENTS)
      : (existing.recentAppointments || []);
    const latest = recentAppointments[0] || {};
    const next = {
      ...existing,
      canonical,
      fullName: nameForRoutineUpdate(existing, patient.fullName),
      fileNo: preferValue(existing.fileNo, patient.fileNo, { locked: lockedFields.includes('fileNo') }),
      mobile: preferValue(existing.mobile, patient.mobile, { locked: lockedFields.includes('mobile') }),
      nationalId: preferValue(existing.nationalId, patient.nationalId, { locked: lockedFields.includes('nationalId') }),
      phoneRelationship: patient.phoneRelationship || existing.phoneRelationship || '',
      aliases: [...new Set([...(existing.aliases || []), ...incomingAliases])],
      clinicIds: [...new Set([...(existing.clinicIds || []), ...(clinicId ? [clinicId] : [])])],
      latestClinicId: latest.clinicId || existing.latestClinicId || clinicId,
      latestPatientId: latest.patientId || existing.latestPatientId || patient.id,
      lastAppointmentDate: latest.date || existing.lastAppointmentDate || date,
      latestStart: latest.start || existing.latestStart || cleanText(source.start, 8),
      latestStatus: latest.status || existing.latestStatus || cleanText(source.status, 30),
      latestProcedure: latest.procedure || existing.latestProcedure || cleanText(source.procedure, 180),
      treatmentPlanStatus: latest.treatmentPlanStatus || cleanText(source.treatmentPlanStatus, 30) || existing.treatmentPlanStatus || '',
      adminNotes: mergeNotes(existing.adminNotes, patient.adminNotes),
      recentAppointments,
      firstSeenAt: Number(existing.firstSeenAt || recordUpdatedAt),
      lastSeenAt: Math.max(Number(existing.lastSeenAt || 0), recordUpdatedAt),
      updatedAt: recordUpdatedAt,
      updatedBy: cleanText(meta.actor, 120)
    };
    next.dataQualityFlags = reviewFlagsFor({ ...next, notesReviewed: Boolean(next.notesReviewedAt) }, { sharedPhone: Boolean(resolution.sharedPhoneCanonical) });
    next.reviewRequired = next.dataQualityFlags.length > 0;
    if (JSON.stringify(existing) !== JSON.stringify(next)) changed = true;
    records[canonical] = next;
    for (const alias of strongAliasesFor(next)) { const linked = owners.get(alias) || new Set(); linked.add(canonical); owners.set(alias, linked); }
    if (phoneAliasFor(next) && !phones.has(phoneAliasFor(next))) phones.set(phoneAliasFor(next), canonical);
    next.aliases.forEach(alias => {
      if (alias.startsWith('phone:') && aliases[alias] && aliases[alias] !== canonical) return;
      aliases[alias] = canonical;
    });
    if (resolution.sharedPhoneCanonical && records[resolution.sharedPhoneCanonical]) {
      const shared = { ...records[resolution.sharedPhoneCanonical] };
      shared.dataQualityFlags = [...new Set([...(shared.dataQualityFlags || []), 'shared_phone'])];
      shared.reviewRequired = true;
      records[resolution.sharedPhoneCanonical] = shared;
      changed = true;
    }
  }

  if (!changed) return { changed: false, revision: Number(registry.revision || 0) };
  const keep = Object.keys(records).sort((a, b) => Number(records[b]?.lastSeenAt || records[b]?.updatedAt || 0) - Number(records[a]?.lastSeenAt || records[a]?.updatedAt || 0)).slice(0, MAX_RECORDS);
  const allowed = new Set(keep);
  const nextRegistry = {
    records: Object.fromEntries(keep.map(canonical => [canonical, records[canonical]])),
    aliases: Object.fromEntries(Object.entries(aliases).filter(([, canonical]) => allowed.has(canonical))),
    revision: Number(registry.revision || 0) + 1,
    updatedAt: batchUpdatedAt
  };
  const saved = await saveRegistrySnapshot(store, nextRegistry, etag);
  if (!saved.modified) {
    if (Number(meta._casAttempt || 0) >= 2) throw new Error('Directory revision conflict');
    return upsertPatientDirectory(patients, { ...meta, _casAttempt: Number(meta._casAttempt || 0) + 1 });
  }
  return { changed: true, revision: nextRegistry.revision, records: nextRegistry.records };
}

export async function correctDirectoryPatient(lookupAliases, value, meta = {}) {
  const store = directoryStore();
  const { registry, etag } = await readRegistrySnapshot(store);
  const aliases = { ...(registry.aliases || {}) };
  const records = { ...(registry.records || {}) };
  const normalizedAliases = [...new Set((lookupAliases || []).filter(alias => /^(file|national):/.test(alias)))];
  const patient = directoryPatient(value);
  const nextAliases = aliasesFor(patient);
  // تصحيح سجل بعينه من «قاعدة بيانات المرضى» (2026-12-19): حتى السجل الذي لا رقم ملف ولا هوية له.
  // المعرّفات القوية الجديدة (ملف/هوية) يجب ألا تخص مريضًا آخر؛ لا دمج ولا ربط بالاسم أو الجوال.
  const targetCanonical = cleanText(meta.canonical, 128);
  let validation;
  if (targetCanonical) {
    if (!records[targetCanonical]) throw new Error('not_found');
    const owners = aliasOwners(records);
    const clash = strongAliasesFor(patient).some(alias => (aliases[alias] && aliases[alias] !== targetCanonical && records[aliases[alias]]) || [...(owners.get(alias) || [])].some(owner => owner !== targetCanonical));
    validation = clash ? { valid: false, reason: 'identity_conflict' } : { valid: true, canonical: targetCanonical };
  } else validation = validateDirectoryCorrection(registry, normalizedAliases, patient);
  if (!validation.valid) throw new Error(validation.reason);
  const canonical = validation.canonical;
  const existing = records[canonical] || {};
  const correctionId = cleanText(meta.correctionId, 120);
  if (correctionId && existing.lastCorrectionId === correctionId) {
    return { canonical, record: existing, revision: Number(registry.revision || 0), duplicate: true };
  }
  const now = Date.now();
  const fromAliases = strongAliasesFor(existing);
  const nameChanged = Boolean(existing.fullName && patient.fullName && !namesCompatible(existing.fullName, patient.fullName));
  const identityChanged = fromAliases.some(alias => !strongAliasesFor(patient).includes(alias)) || strongAliasesFor(patient).some(alias => !fromAliases.includes(alias));
  if ([...(existing.aliases || []), ...nextAliases, ...normalizedAliases].some(alias => /^(file|national):/.test(alias) && aliases[alias] && aliases[alias] !== canonical)) throw new Error('identity_conflict');
  const next = {
    ...existing,
    canonical,
    fullName: preferValue(existing.fullName, patient.fullName, { force: true, name: true }),
    authoritativeFullName: literalPatientName(patient.fullName),
    fileNo: preferValue(existing.fileNo, patient.fileNo, { force: true }),
    mobile: preferValue(existing.mobile, patient.mobile, { force: true }),
    nationalId: patient.nationalId || '',
    phoneRelationship: Object.prototype.hasOwnProperty.call(value||{},'phoneRelationship') ? patient.phoneRelationship : existing.phoneRelationship || '',
    adminNotes: patient.adminNotes || existing.adminNotes || '',
    notesReviewedAt: patient.notesReviewed ? now : Number(existing.notesReviewedAt || 0),
    aliases: [...new Set([...(existing.aliases || []), ...normalizedAliases, ...nextAliases])],
    lockedFields: ['fullName', 'fileNo', 'mobile', 'nationalId'],
    updatedAt: now,
    lastSeenAt: Math.max(Number(existing.lastSeenAt || 0), now),
    correctedAt: now,
    nameVerifiedAt: now,
    nameVerificationSource: 'admin_correction',
    nameCorrections: nameChanged || identityChanged ? [...(existing.nameCorrections || []), { from: literalPatientName(existing.fullName), to: patient.fullName, fromAliases, toAliases: strongAliasesFor(patient), at: now, correctionId }].slice(-20) : (existing.nameCorrections || []),
    lastCorrectionId: correctionId || existing.lastCorrectionId || '',
    updatedBy: cleanText(meta.actor, 120)
  };
  next.dataQualityFlags = reviewFlagsFor({ ...next, notesReviewed: Boolean(next.notesReviewedAt) });
  next.reviewRequired = next.dataQualityFlags.length > 0;
  records[canonical] = next;
  next.aliases.forEach(alias => { aliases[alias] = canonical; });
  const nextRegistry = { records, aliases, revision: Number(registry.revision || 0) + 1, updatedAt: now };
  const saved = await saveRegistrySnapshot(store, nextRegistry, etag);
  if (!saved.modified) {
    if (Number(meta._casAttempt || 0) >= 2) throw new Error('Directory revision conflict');
    return correctDirectoryPatient(lookupAliases, value, { ...meta, _casAttempt: Number(meta._casAttempt || 0) + 1 });
  }
  return { canonical, record: next, revision: nextRegistry.revision };
}

// دمج سجل مكرر في سجله الكامل (2026-12-26، بطلب الإدارة صراحة لكل حالة):
// المصدر بلا رقم ملف ولا هوية، والهدف له رقم ملف أو هوية، والجوال نفسه، واسم المصدر جزء أول من اسم الهدف.
// لا يُدمج سجلان لكل منهما رقم ملف أو هوية، ولا يُدمج بالاسم وحده أو بالجوال وحده.
export const validateDirectoryMerge = (records = {}, sourceCanonical = '', targetCanonical = '') => {
  const source = records[sourceCanonical], target = records[targetCanonical];
  if (!source || !target) return { valid: false, reason: 'not_found' };
  if (sourceCanonical === targetCanonical) return { valid: false, reason: 'same_record' };
  if (strongAliasesFor(source).length) return { valid: false, reason: 'source_has_identity' };
  if (!strongAliasesFor(target).length) return { valid: false, reason: 'target_without_identity' };
  const sourcePhone = normalizePatientPhone(source.mobile), targetPhone = normalizePatientPhone(target.mobile);
  if (!sourcePhone || sourcePhone !== targetPhone) return { valid: false, reason: 'phone_mismatch' };
  if (!namesCompatible(source.fullName, target.authoritativeFullName || target.fullName)) return { valid: false, reason: 'name_mismatch' };
  return { valid: true };
};

export async function mergeDirectoryDuplicate(sourceCanonical, targetCanonical, meta = {}) {
  const store = directoryStore();
  const { registry, etag } = await readRegistrySnapshot(store);
  const records = { ...(registry.records || {}) };
  const aliases = { ...(registry.aliases || {}) };
  const sourceKey = cleanText(sourceCanonical, 128), targetKey = cleanText(targetCanonical, 128);
  const validation = validateDirectoryMerge(records, sourceKey, targetKey);
  if (!validation.valid) throw new Error(validation.reason);
  const source = records[sourceKey], target = records[targetKey];
  const now = Date.now();
  const merged = mergeRecords(target, source);
  const next = {
    ...merged,
    canonical: targetKey,
    fullName: target.fullName,
    authoritativeFullName: target.authoritativeFullName || '',
    fileNo: target.fileNo || '',
    nationalId: target.nationalId || '',
    mobile: target.mobile || '',
    lockedFields: [...new Set(target.lockedFields || [])],
    lastSeenAt: Math.max(Number(target.lastSeenAt || 0), Number(source.lastSeenAt || 0)),
    mergedFrom: [...(target.mergedFrom || []), { canonical: sourceKey, fullName: literalPatientName(source.fullName), at: now, by: cleanText(meta.actor, 120) }].slice(-20),
    updatedAt: now,
    updatedBy: cleanText(meta.actor, 120)
  };
  const latest = (next.recentAppointments || [])[0];
  if (latest) {
    next.lastAppointmentDate = latest.date || next.lastAppointmentDate;
    next.latestClinicId = latest.clinicId || next.latestClinicId;
  }
  next.dataQualityFlags = reviewFlagsFor({ ...next, notesReviewed: Boolean(next.notesReviewedAt) });
  next.reviewRequired = next.dataQualityFlags.length > 0;
  records[targetKey] = next;
  delete records[sourceKey];
  Object.keys(aliases).forEach(alias => { if (aliases[alias] === sourceKey) aliases[alias] = targetKey; });
  const nextRegistry = { records, aliases, revision: Number(registry.revision || 0) + 1, updatedAt: now };
  const saved = await saveRegistrySnapshot(store, nextRegistry, etag);
  if (!saved.modified) {
    if (Number(meta._casAttempt || 0) >= 2) throw new Error('Directory revision conflict');
    return mergeDirectoryDuplicate(sourceCanonical, targetCanonical, { ...meta, _casAttempt: Number(meta._casAttempt || 0) + 1 });
  }
  return { canonical: targetKey, record: next, revision: nextRegistry.revision };
}

export async function importPatientDirectory(values, meta = {}) {
  const input = Array.isArray(values) ? values.slice(0, 3000) : [];
  const store = directoryStore();
  const { registry, etag } = await readRegistrySnapshot(store);
  const aliases = { ...(registry.aliases || {}) };
  const records = { ...(registry.records || {}) };
  const owners = aliasOwners(records), phones = phoneOwners(records);
  const now = Date.now();
  const result = { received: input.length, created: 0, updated: 0, correctedNames: 0, correctedFields: 0, completedFields: 0, skipped: 0, conflicts: 0, reviewRequired: 0, sharedPhones: 0, errors: [] };
  const normalizedInput = input.map(directoryPatient);
  const grouped = new Map(), blocked = new Set(), parents = input.map((_, index) => index);
  const root = index => { while (parents[index] !== index) index = parents[index] = parents[parents[index]]; return index; };
  normalizedInput.forEach((patient, index) => strongAliasesFor(patient).forEach(alias => {
    const prior = grouped.get(alias); if (prior !== undefined) parents[root(index)] = root(prior); else grouped.set(alias, index);
  }));
  const components = new Map(); normalizedInput.forEach((_, index) => {
    const key = root(index), indices = components.get(key) || []; indices.push(index); components.set(key, indices);
  });
  components.forEach(indices => {
    if (indices.some((index, offset) => indices.slice(offset + 1).some(other => !namesCompatible(normalizedInput[index].fullName, normalizedInput[other].fullName)))) indices.forEach(index => blocked.add(index));
  });

  for (let index = 0; index < input.length; index += 1) {
    const patient = normalizedInput[index];
    const identityAliases = aliasesFor(patient);
    if (!patient.fullName || !identityAliases.length) {
      result.skipped += 1;
      if (result.errors.length < 80) result.errors.push({ row: index + 2, reason: !patient.fullName ? 'name_required' : 'identity_required' });
      continue;
    }
    if (blocked.has(index)) {
      result.conflicts += 1;
      if (result.errors.length < 80) result.errors.push({ row: index + 2, reason: 'name_conflict' });
      continue;
    }
    const resolution = resolveCanonical(records, aliases, patient, owners, phones);
    if (resolution.conflict || !resolution.canonical) {
      result.conflicts += 1;
      if (result.errors.length < 80) result.errors.push({ row: index + 2, reason: resolution.nameConflict ? 'name_conflict' : 'identity_conflict' });
      continue;
    }
    const canonical = resolution.canonical;
    const existing = records[canonical] || {};
    const fileAlias = identityAliases.find(alias => alias.startsWith('file:')) || '';
    // Historical correction provenance permits reading old appointments, not
    // rolling back a verified identity or its contact details through import.
    if ([existing.fullName, existing.authoritativeFullName].filter(Boolean).some(name => !namesCompatible(name, patient.fullName))) {
      result.conflicts += 1;
      if (result.errors.length < 80) result.errors.push({ row: index + 2, reason: 'name_conflict' });
      continue;
    }
    const matchedByFile = Boolean(fileAlias && aliases[fileAlias] === canonical && Object.keys(existing).length);
    const clinicId = cleanText(input[index]?.clinicId || meta.clinicId, 20);
    const nextName = authoritativeImportName(existing.fullName, patient.fullName, { matchedByFile, locked: Boolean(existing.correctedAt) && existing.lockedFields?.includes('fullName') });
    const correctedLock = field => Boolean(existing.correctedAt && existing.lockedFields?.includes(field));
    const importedNameIsAuthoritative = Boolean(!correctedLock('fullName') && patient.fileNo && nextName.split(/\s+/).filter(Boolean).length >= 2);
    const nextMobile = correctedLock('mobile') ? (existing.mobile || '') : authoritativeImportField(existing.mobile, patient.mobile, { matchedByFile: matchedByFile && !resolution.sharedPhoneCanonical, valid: /^05\d{8}$/.test(patient.mobile) });
    const nextNationalId = correctedLock('nationalId') ? (existing.nationalId || '') : authoritativeImportField(existing.nationalId, patient.nationalId, { matchedByFile, valid: /^\d{10}$/.test(patient.nationalId) });
    const next = {
      ...existing,
      canonical,
      id: existing.id || patient.id,
      fullName: nextName,
      authoritativeFullName: importedNameIsAuthoritative ? literalPatientName(nextName) : (existing.authoritativeFullName || ''),
      fileNo: existing.fileNo || patient.fileNo,
      mobile: nextMobile,
      nationalId: nextNationalId,
      phoneRelationship: patient.phoneRelationship || existing.phoneRelationship || '',
      adminNotes: mergeNotes(existing.adminNotes, patient.adminNotes),
      aliases: [...new Set([...(existing.aliases || []), ...identityAliases])],
      clinicIds: [...new Set([...(existing.clinicIds || []), ...(clinicId ? [clinicId] : [])])],
      latestClinicId: existing.latestClinicId || clinicId,
      latestPatientId: existing.latestPatientId || patient.id,
      lockedFields: [...new Set([...(existing.lockedFields || []), ...(importedNameIsAuthoritative ? ['fullName'] : [])])],
      nameVerifiedAt: importedNameIsAuthoritative ? now : Number(existing.nameVerifiedAt || 0),
      nameVerificationSource: importedNameIsAuthoritative ? 'file_import' : (existing.nameVerificationSource || ''),
      firstSeenAt: Number(existing.firstSeenAt || now),
      lastSeenAt: Math.max(Number(existing.lastSeenAt || 0), now),
      updatedAt: now,
      importedAt: now,
      updatedBy: cleanText(meta.actor, 120)
    };
    if (matchedByFile && existing.fullName && next.fullName !== existing.fullName) result.correctedNames += 1;
    if (matchedByFile) {
      result.correctedFields += ['mobile', 'nationalId'].filter(field => existing[field] && next[field] !== existing[field]).length;
      result.completedFields += ['mobile', 'nationalId'].filter(field => !existing[field] && Boolean(next[field])).length;
    }
    next.dataQualityFlags = reviewFlagsFor({ ...next, notesReviewed: Boolean(next.notesReviewedAt) }, { sharedPhone: Boolean(resolution.sharedPhoneCanonical) });
    next.reviewRequired = next.dataQualityFlags.length > 0;
    records[canonical] = next;
    for (const alias of strongAliasesFor(next)) { const linked = owners.get(alias) || new Set(); linked.add(canonical); owners.set(alias, linked); }
    if (phoneAliasFor(next) && !phones.has(phoneAliasFor(next))) phones.set(phoneAliasFor(next), canonical);
    next.aliases.forEach(alias => {
      if (alias.startsWith('phone:') && aliases[alias] && aliases[alias] !== canonical) return;
      aliases[alias] = canonical;
    });
    if (next.reviewRequired) result.reviewRequired += 1;
    if (resolution.sharedPhoneCanonical) {
      result.sharedPhones += 1;
      const shared = records[resolution.sharedPhoneCanonical];
      if (shared) records[resolution.sharedPhoneCanonical] = { ...shared, dataQualityFlags: [...new Set([...(shared.dataQualityFlags || []), 'shared_phone'])], reviewRequired: true };
    }
    if (Object.keys(existing).length) result.updated += 1;
    else result.created += 1;
  }

  if (!result.created && !result.updated) return { ...result, revision: Number(registry.revision || 0), records: registry.records || {} };
  const keep = Object.keys(records).sort((left, right) => Number(records[right]?.lastSeenAt || records[right]?.updatedAt || 0) - Number(records[left]?.lastSeenAt || records[left]?.updatedAt || 0)).slice(0, MAX_RECORDS);
  const allowed = new Set(keep);
  const nextRegistry = {
    records: Object.fromEntries(keep.map(canonical => [canonical, records[canonical]])),
    aliases: Object.fromEntries(Object.entries(aliases).filter(([, canonical]) => allowed.has(canonical))),
    revision: Number(registry.revision || 0) + 1,
    updatedAt: now
  };
  const reconciled = reconcileDirectorySnapshot(nextRegistry, { actor: meta.actor || 'patient-import', now });
  const saved = await saveRegistrySnapshot(store, reconciled.registry, etag);
  if (!saved.modified) {
    if (Number(meta._casAttempt || 0) >= 2) throw new Error('Directory revision conflict');
    return importPatientDirectory(values, { ...meta, _casAttempt: Number(meta._casAttempt || 0) + 1 });
  }
  return { ...result, duplicateRecordsMerged: reconciled.duplicateRecordsMerged, filesReviewed: reconciled.filesReviewed, correctedNames: result.correctedNames + reconciled.correctedNames, revision: reconciled.registry.revision, records: reconciled.registry.records };
}

export const __test = { directoryPatient, literalPatientName, aliasesFor, strongAliasesFor, phoneAliasFor, identityConflict, normalizedName, namesCompatible, reviewFlagsFor, resolveCanonical, resolveDirectoryPatient, enrichPatientFromDirectory, nameScore, preferValue, authoritativeImportName, authoritativeImportField, nameForRoutineUpdate, appointmentSnapshot, mergeRecords, authoritativeNameRecord, reconcileDirectorySnapshot };
