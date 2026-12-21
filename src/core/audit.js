import { createHash } from 'node:crypto';

/**
 * Produces a deterministic canonical JSON string with recursively sorted object keys.
 */
export function canonicalizeJson(value) {
  if (value === null || value === undefined) return 'null';
  if (typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalizeJson(item)).join(',')}]`;
  }
  const keys = Object.keys(value).sort();
  const pairs = keys
    .filter((k) => value[k] !== undefined)
    .map((k) => `${JSON.stringify(k)}:${canonicalizeJson(value[k])}`);
  return `{${pairs.join(',')}}`;
}

/**
 * Computes a SHA-256 hex digest over a canonicalized payload.
 */
export function computeAuditHash(payload) {
  const canonical = canonicalizeJson(payload);
  return createHash('sha256').update(canonical, 'utf8').digest('hex');
}

/**
 * Extracts the immutable core fields hashed for tamper-evidence.
 * Explicitly excludes citizenship/nationality PII (8 U.S.C. §1324b).
 */
function buildCanonicalReceiptBody(input) {
  return {
    projectKey: String(input.projectKey || 'UNKNOWN').toUpperCase(),
    issueKey: String(input.issueKey || 'UNKNOWN').toUpperCase(),
    action: String(input.action || 'MANUAL_VERIFY'),
    actorAccountId: String(input.actorAccountId || 'system'),
    assigneeRef: String(input.assigneeRef || 'unassigned'),
    regime: String(input.regime || 'UNCONTROLLED'),
    controlCode: String(input.controlCode || 'UNCONTROLLED').toUpperCase(),
    verdict: String(input.verdict || 'UNVERIFIED'),
    statutoryPenaltyMaxUsd: Number(input.statutoryPenaltyMaxUsd || 0),
    statuteCitations: Array.isArray(input.statuteCitations)
      ? [...input.statuteCitations].map(String)
      : [],
    timestamp: String(input.timestamp || new Date().toISOString()),
  };
}

/**
 * Creates a tamper-evident SHA-256 AuditReceipt (zero citizenship PII stored).
 */
export function createAuditReceipt(input) {
  const body = buildCanonicalReceiptBody(input);
  const sha256 = computeAuditHash(body);
  const tsMs = Date.parse(body.timestamp) || Date.now();
  const receiptId = `dg-${tsMs}-${sha256.slice(0, 8)}`;

  return {
    receiptId,
    ...body,
    sha256,
  };
}

/**
 * Verifies that an AuditReceipt has not been tampered with since creation.
 */
export function verifyAuditReceipt(receipt) {
  if (!receipt || typeof receipt !== 'object' || typeof receipt.sha256 !== 'string') {
    return false;
  }
  const body = buildCanonicalReceiptBody(receipt);
  const expectedHash = computeAuditHash(body);
  return expectedHash === receipt.sha256;
}
