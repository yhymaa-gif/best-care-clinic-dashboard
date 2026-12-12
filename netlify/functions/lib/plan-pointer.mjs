// Writes a copy of a costed-plan record (day pointer or patient-identity pointer) without moving
// it backwards (QA3 R2, docs/CHECKPOINT-qa2-sync.md). A pointer that already holds the same plan
// number at the same or a newer revision is left alone; a pointer that holds another plan is
// replaced only when the caller asks for it (the editor PUT does, the approval endpoint does not).
export async function writePlanPointer(store, key, record, { replaceOtherPlan = false, createIfMissing = true } = {}) {
  const planNo = String(record?.plan?.meta?.planNo || '');
  const revision = Number(record?.revision || 0);
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const snapshot = await store.getWithMetadata(key, { type: 'json', consistency: 'strong' });
    const current = snapshot?.data;
    if (!current) {
      if (!createIfMissing) return false;
      const write = await store.setJSON(key, record, { onlyIfNew: true });
      if (write?.modified) return true;
      continue;
    }
    const samePlan = Boolean(planNo) && current?.plan?.meta?.planNo === planNo;
    if (!samePlan && !replaceOtherPlan) return false;
    if (samePlan && Number(current.revision || 0) >= revision) return false;
    const write = await store.setJSON(key, record, snapshot?.etag ? { onlyIfMatch: snapshot.etag } : {});
    if (write?.modified) return true;
  }
  return false;
}
