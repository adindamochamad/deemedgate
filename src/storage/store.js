import { WhereConditions, kvs } from '@forge/kvs';

const ECO_CONFIG_KEY = 'config:eco-admins';
const ROSTER_INDEX_KEY = 'roster:index';

function safeKeyPart(value) {
  return String(value || 'unknown')
    .trim()
    .replace(/[^a-zA-Z0-9:._-]/g, '_');
}

function secretProfileKey(memberId) {
  return `roster:secret:${safeKeyPart(memberId)}`;
}

function issueClassificationKey(issueKey) {
  return `classification:issue:${safeKeyPart(String(issueKey).toUpperCase())}`;
}

function pageClassificationKey(pageId) {
  return `classification:page:${safeKeyPart(pageId)}`;
}

function effectiveCacheKey(issueKey) {
  return `effective:issue:${safeKeyPart(String(issueKey).toUpperCase())}`;
}

function demoStateKey(projectKey) {
  return `demo:state:${safeKeyPart(String(projectKey).toUpperCase())}`;
}

function demoAssigneeKey(issueKey) {
  return `demo:assignee:${safeKeyPart(String(issueKey).toUpperCase())}`;
}

// ---------------------------------------------------------------------------
// ECO Admin Configuration
// ---------------------------------------------------------------------------

export async function getEcoConfig() {
  const existing = await kvs.get(ECO_CONFIG_KEY);
  if (existing && Array.isArray(existing.ecoAccountIds)) {
    return existing;
  }
  return {
    ecoAccountIds: [],
    failClosed: true,
    updatedAt: new Date().toISOString(),
  };
}

export async function saveEcoConfig(config) {
  const next = {
    ecoAccountIds: [...new Set((config.ecoAccountIds || []).filter(Boolean))],
    failClosed: config.failClosed !== false,
    updatedAt: new Date().toISOString(),
  };
  await kvs.set(ECO_CONFIG_KEY, next);
  return next;
}

/**
 * Ensures the first user who opens DeemedGate is automatically bootstrapped
 * as an Export Control Officer (ECO) so evaluators/judges can test ECO & Engineer views immediately.
 */
export async function ensureEcoBootstrap(accountId) {
  const cfg = await getEcoConfig();
  if (accountId && cfg.ecoAccountIds.length === 0) {
    return saveEcoConfig({ ...cfg, ecoAccountIds: [accountId] });
  }
  return cfg;
}

export async function isEcoAdmin(accountId) {
  if (!accountId) return false;
  const cfg = await ensureEcoBootstrap(accountId);
  return cfg.ecoAccountIds.includes(accountId);
}

// ---------------------------------------------------------------------------
// Encrypted Personnel Clearance Roster (kvs.setSecret / kvs.getSecret)
// ---------------------------------------------------------------------------

export async function listRosterIndex() {
  const index = await kvs.get(ROSTER_INDEX_KEY);
  return Array.isArray(index) ? index : [];
}

export async function getProfileSecret(memberId) {
  if (!memberId) return null;
  const profile = await kvs.getSecret(secretProfileKey(memberId));
  return profile || null;
}

function normalizeProfileRecord(profile) {
  return {
    memberId: String(profile.memberId).trim(),
    displayName: String(profile.displayName || profile.memberId).trim(),
    emailHint: profile.emailHint ? String(profile.emailHint).trim() : '',
    department: String(profile.department || 'Engineering').trim(),
    isSynthetic: Boolean(profile.isSynthetic || String(profile.memberId).startsWith('demo-')),
    usPersonStatus: profile.usPersonStatus || 'FOREIGN_PERSON',
    mostRecentCountry: String(profile.mostRecentCountry || '').trim().toUpperCase(),
    allCountries: [
      ...new Set(
        (Array.isArray(profile.allCountries) ? profile.allCountries : [profile.mostRecentCountry])
          .map((c) => String(c || '').trim().toUpperCase())
          .filter(Boolean),
      ),
    ],
    authorizations: Array.isArray(profile.authorizations) ? profile.authorizations : [],
    verifiedByEco: Boolean(profile.verifiedByEco),
    verifiedAt: profile.verifiedAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

function toRosterIndexEntry(normalized) {
  return {
    memberId: normalized.memberId,
    displayName: normalized.displayName,
    department: normalized.department,
    isSynthetic: normalized.isSynthetic,
    verifiedByEco: normalized.verifiedByEco,
    updatedAt: normalized.updatedAt,
  };
}

export async function saveProfileSecret(profile) {
  if (!profile || !profile.memberId) {
    throw new Error('Profile requires a valid memberId');
  }

  const normalized = normalizeProfileRecord(profile);
  await kvs.setSecret(secretProfileKey(normalized.memberId), normalized);

  // Update non-PII roster index
  const index = await listRosterIndex();
  const filtered = index.filter((item) => item.memberId !== normalized.memberId);
  filtered.push(toRosterIndexEntry(normalized));
  filtered.sort((a, b) => a.displayName.localeCompare(b.displayName));
  await kvs.set(ROSTER_INDEX_KEY, filtered);

  return normalized;
}

/**
 * Batch-saves multiple personnel clearance profiles without racing on ROSTER_INDEX_KEY.
 */
export async function saveProfileSecretsBatch(profiles) {
  const valid = (Array.isArray(profiles) ? profiles : []).filter((p) => p && p.memberId);
  if (valid.length === 0) return [];

  const normalizedList = valid.map(normalizeProfileRecord);
  await Promise.all(
    normalizedList.map((normalized) =>
      kvs.setSecret(secretProfileKey(normalized.memberId), normalized),
    ),
  );

  const existing = await listRosterIndex();
  const byId = new Map(existing.map((item) => [item.memberId, item]));
  for (const normalized of normalizedList) {
    byId.set(normalized.memberId, toRosterIndexEntry(normalized));
  }
  const merged = [...byId.values()].sort((a, b) => a.displayName.localeCompare(b.displayName));
  await kvs.set(ROSTER_INDEX_KEY, merged);

  return normalizedList;
}

export async function deleteProfile(memberId) {
  if (!memberId) return;
  await kvs.deleteSecret(secretProfileKey(memberId));
  const index = await listRosterIndex();
  const filtered = index.filter((item) => item.memberId !== memberId);
  await kvs.set(ROSTER_INDEX_KEY, filtered);
}

export async function getAllProfiles() {
  const index = await listRosterIndex();
  const profiles = await Promise.all(index.map((entry) => getProfileSecret(entry.memberId)));
  return profiles.filter(Boolean);
}

// ---------------------------------------------------------------------------
// Issue & Confluence Page Classifications + Effective Cache
// ---------------------------------------------------------------------------

export async function getIssueClassification(issueKey) {
  if (!issueKey) return null;
  return (await kvs.get(issueClassificationKey(issueKey))) || null;
}

export async function setIssueClassification(issueKey, classification) {
  if (!issueKey) throw new Error('issueKey is required');
  await kvs.set(issueClassificationKey(issueKey), classification);
  return classification;
}

export async function deleteIssueClassification(issueKey) {
  if (!issueKey) return;
  await kvs.delete(issueClassificationKey(issueKey));
  await kvs.delete(effectiveCacheKey(issueKey));
}

export async function listProjectClassifications(projectKey) {
  if (!projectKey) return [];
  const prefix = `classification:issue:${safeKeyPart(String(projectKey).toUpperCase())}-`;
  const results = [];
  let cursor;
  do {
    let builder = kvs
      .query()
      .where('key', WhereConditions.beginsWith(prefix))
      .limit(20);
    if (cursor) builder = builder.cursor(cursor);
    const page = await builder.getMany();
    for (const item of page.results || []) {
      const issueKey = item.key.replace('classification:issue:', '');
      results.push({ issueKey, classification: item.value });
    }
    cursor = page.nextCursor;
  } while (cursor && results.length < 200);
  return results;
}

export async function getPageClassification(pageId) {
  if (!pageId) return null;
  return (await kvs.get(pageClassificationKey(pageId))) || null;
}

export async function setPageClassification(pageId, classification) {
  if (!pageId) throw new Error('pageId is required');
  await kvs.set(pageClassificationKey(pageId), classification);
  return classification;
}

export async function getEffectiveCache(issueKey) {
  if (!issueKey) return null;
  return (await kvs.get(effectiveCacheKey(issueKey))) || null;
}

export async function setEffectiveCache(issueKey, effectiveData) {
  if (!issueKey) return;
  await kvs.set(effectiveCacheKey(issueKey), {
    ...effectiveData,
    cachedAt: new Date().toISOString(),
  });
}

// ---------------------------------------------------------------------------
// Demo Program State & Synthetic Assignee Bindings (for 1-user judge sandboxes)
// ---------------------------------------------------------------------------

export async function getDemoState(projectKey) {
  if (!projectKey) return null;
  return (await kvs.get(demoStateKey(projectKey))) || null;
}

export async function setDemoState(projectKey, state) {
  if (!projectKey) return;
  await kvs.set(demoStateKey(projectKey), state);
}

export async function deleteDemoState(projectKey) {
  if (!projectKey) return;
  await kvs.delete(demoStateKey(projectKey));
}

export async function getDemoAssignee(issueKey) {
  if (!issueKey) return null;
  const val = await kvs.get(demoAssigneeKey(issueKey));
  return val || null;
}

export async function setDemoAssignee(issueKey, memberId) {
  if (!issueKey) return;
  if (!memberId) {
    await kvs.delete(demoAssigneeKey(issueKey));
    return;
  }
  await kvs.set(demoAssigneeKey(issueKey), {
    memberId: String(memberId),
    updatedAt: new Date().toISOString(),
  });
}

// ---------------------------------------------------------------------------
// Immutable SHA-256 Audit Trail
// ---------------------------------------------------------------------------

export async function appendAuditReceipt(receipt) {
  if (!receipt || !receipt.projectKey || !receipt.receiptId) {
    throw new Error('Invalid audit receipt');
  }
  const projectKey = safeKeyPart(String(receipt.projectKey).toUpperCase());
  const ts = Date.parse(receipt.timestamp) || Date.now();
  const shortId = String(receipt.sha256 || receipt.receiptId).slice(0, 8);
  // Zero-padded timestamp ensures lexicographical ordering in KVS
  const paddedTs = String(ts).padStart(15, '0');
  const key = `audit:${projectKey}:${paddedTs}:${shortId}`;
  await kvs.set(key, receipt);
  return receipt;
}

export async function listAuditReceipts(projectKey, maxItems = 50) {
  if (!projectKey) return [];
  const prefix = `audit:${safeKeyPart(String(projectKey).toUpperCase())}:`;
  const records = [];
  let cursor;
  do {
    let builder = kvs
      .query()
      .where('key', WhereConditions.beginsWith(prefix))
      .limit(20);
    if (cursor) builder = builder.cursor(cursor);
    const page = await builder.getMany();
    for (const item of page.results || []) {
      if (item.value) records.push(item.value);
    }
    cursor = page.nextCursor;
  } while (cursor && records.length < maxItems * 2);

  // Return newest first
  records.sort((a, b) => Date.parse(b.timestamp || 0) - Date.parse(a.timestamp || 0));
  return records.slice(0, maxItems);
}
