import assert from 'node:assert/strict';
import test from 'node:test';
import {
  canonicalizeJson,
  computeAuditHash,
  createAuditReceipt,
  verifyAuditReceipt,
} from '../src/core/audit.js';

test('canonicalizeJson produces identical output regardless of object key insertion order', () => {
  const a = { z: 1, a: { d: 4, b: 2 }, arr: [{ y: 2, x: 1 }] };
  const b = { arr: [{ x: 1, y: 2 }], a: { b: 2, d: 4 }, z: 1 };
  assert.equal(canonicalizeJson(a), canonicalizeJson(b));
  assert.equal(computeAuditHash(a), computeAuditHash(b));
});

test('createAuditReceipt produces valid 64-char SHA-256 hex digest and verifies cleanly', () => {
  const receipt = createAuditReceipt({
    projectKey: 'AERO',
    issueKey: 'AERO-2',
    action: 'TRANSITION_BLOCKED',
    actorAccountId: '712020:5bc4f382-6b5a-4635-897b-f43cfefd6473',
    assigneeRef: 'demo-wei-chen',
    regime: 'ITAR',
    controlCode: 'USML-IV',
    verdict: 'PROHIBITED',
    statutoryPenaltyMaxUsd: 1271078,
    statuteCitations: ['22 CFR §120.50(b)', '22 CFR §126.1', '22 CFR §127.10'],
    timestamp: '2026-12-20T12:00:00.000Z',
  });

  assert.match(receipt.sha256, /^[a-f0-9]{64}$/);
  assert.match(receipt.receiptId, /^dg-\d+-[a-f0-9]{8}$/);
  assert.equal(verifyAuditReceipt(receipt), true);
});

test('createAuditReceipt is deterministic for identical inputs', () => {
  const input = {
    projectKey: 'AERO',
    issueKey: 'AERO-1',
    action: 'TRANSITION_ALLOWED',
    actorAccountId: 'acc-1',
    assigneeRef: 'demo-marcus-vance',
    regime: 'EAR',
    controlCode: '3E001',
    verdict: 'CLEAR',
    statutoryPenaltyMaxUsd: 0,
    statuteCitations: ['15 CFR §772.1'],
    timestamp: '2026-12-20T12:05:00.000Z',
  };

  const r1 = createAuditReceipt(input);
  const r2 = createAuditReceipt(input);
  assert.equal(r1.sha256, r2.sha256);
  assert.equal(r1.receiptId, r2.receiptId);
});

test('verifyAuditReceipt detects tampering on verdict, penalty, regime, or controlCode', () => {
  const receipt = createAuditReceipt({
    projectKey: 'AERO',
    issueKey: 'AERO-2',
    action: 'TRANSITION_BLOCKED',
    actorAccountId: 'acc-1',
    assigneeRef: 'demo-wei-chen',
    regime: 'ITAR',
    controlCode: 'USML-IV',
    verdict: 'PROHIBITED',
    statutoryPenaltyMaxUsd: 1271078,
    statuteCitations: ['22 CFR §126.1'],
    timestamp: '2026-12-20T12:00:00.000Z',
  });

  assert.equal(verifyAuditReceipt({ ...receipt, verdict: 'CLEAR' }), false);
  assert.equal(verifyAuditReceipt({ ...receipt, statutoryPenaltyMaxUsd: 0 }), false);
  assert.equal(verifyAuditReceipt({ ...receipt, controlCode: 'EAR99' }), false);
  assert.equal(verifyAuditReceipt({ ...receipt, assigneeRef: 'demo-marcus-vance' }), false);
});

test('createAuditReceipt strips any accidentally passed citizenship/nationality properties', () => {
  const receipt = createAuditReceipt({
    projectKey: 'AERO',
    issueKey: 'AERO-2',
    action: 'MANUAL_VERIFY',
    actorAccountId: 'acc-1',
    assigneeRef: 'demo-wei-chen',
    regime: 'ITAR',
    controlCode: 'USML-IV',
    verdict: 'PROHIBITED',
    statutoryPenaltyMaxUsd: 1271078,
    statuteCitations: ['22 CFR §126.1'],
    timestamp: '2026-12-20T12:00:00.000Z',
    mostRecentCountry: 'CA',
    allCountries: ['CA', 'CN'],
  });

  const serialized = JSON.stringify(receipt);
  assert.equal(serialized.includes('mostRecentCountry'), false);
  assert.equal(serialized.includes('allCountries'), false);
  assert.equal(serialized.includes('"CN"'), false);
});
