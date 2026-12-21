import assert from 'node:assert/strict';
import test from 'node:test';
import { evaluateDeemedExport, findClearedEngineers } from '../src/core/engine.js';
import {
  redactClearedEngineersForRole,
  redactEvaluationForRole,
  redactProfileForRole,
} from '../src/core/redaction.js';

const REF_DATE = '2026-12-20T12:00:00.000Z';

const DR_WEI_CHEN = {
  memberId: 'demo-wei-chen',
  displayName: 'Dr. Wei Chen',
  department: 'Propulsion',
  usPersonStatus: 'FOREIGN_PERSON',
  mostRecentCountry: 'CA',
  allCountries: ['CA', 'CN'],
  authorizations: [],
  verifiedByEco: true,
};

test('8 U.S.C. §1324b: ENGINEER view strips ecoDetail and leaks ZERO citizenship/country fields', () => {
  const raw = evaluateDeemedExport({
    issueKey: 'AERO-2',
    classification: { regime: 'ITAR', controlCode: 'USML-IV' },
    assigneeAccountId: DR_WEI_CHEN.memberId,
    assigneeProfile: DR_WEI_CHEN,
    referenceDate: REF_DATE,
  });

  const redacted = redactEvaluationForRole(raw, 'ENGINEER');
  const serialized = JSON.stringify(redacted);

  assert.equal(redacted.verdict, 'PROHIBITED');
  assert.equal(redacted.allowed, false);
  assert.equal(redacted.privacyRedacted, true);
  assert.equal(redacted.redactionStatute, '8 U.S.C. §1324b');
  assert.equal(redacted.ecoDetail, undefined);
  assert.equal(serialized.includes('countriesEvaluated'), false);
  assert.equal(serialized.includes('triggeringCountries'), false);
  assert.equal(serialized.includes('"CN"'), false);
  assert.equal(serialized.includes('"CA"'), false);
  assert.equal(serialized.includes('China'), false);
  assert.equal(serialized.includes('Canada'), false);
});

test('8 U.S.C. §1324b: MCP role defaults to full redaction and preserves statutory verdict + citations', () => {
  const raw = evaluateDeemedExport({
    issueKey: 'AERO-2',
    classification: { regime: 'ITAR', controlCode: 'USML-IV' },
    assigneeAccountId: DR_WEI_CHEN.memberId,
    assigneeProfile: DR_WEI_CHEN,
    referenceDate: REF_DATE,
  });

  const mcpView = redactEvaluationForRole(raw, 'MCP');
  assert.equal(mcpView.ecoDetail, undefined);
  assert.equal(mcpView.privacyRedacted, true);
  assert.equal(mcpView.statutoryPenaltyMaxUsd, 1271078);
  assert.ok(mcpView.statuteCitations.includes('22 CFR §126.1'));
});

test('ECO role retains full ecoDetail statutory country breakdown', () => {
  const raw = evaluateDeemedExport({
    issueKey: 'AERO-2',
    classification: { regime: 'ITAR', controlCode: 'USML-IV' },
    assigneeAccountId: DR_WEI_CHEN.memberId,
    assigneeProfile: DR_WEI_CHEN,
    referenceDate: REF_DATE,
  });

  const ecoView = redactEvaluationForRole(raw, 'ECO');
  assert.equal(ecoView.privacyRedacted, false);
  assert.deepEqual(ecoView.ecoDetail.countriesEvaluated, ['CA', 'CN']);
  assert.deepEqual(ecoView.ecoDetail.triggeringCountries, ['CN']);
});

test('redactEvaluationForRole fails safe (redacts) when role is omitted or unknown', () => {
  const raw = evaluateDeemedExport({
    issueKey: 'AERO-2',
    classification: { regime: 'ITAR', controlCode: 'USML-IV' },
    assigneeAccountId: DR_WEI_CHEN.memberId,
    assigneeProfile: DR_WEI_CHEN,
    referenceDate: REF_DATE,
  });

  const omitted = redactEvaluationForRole(raw);
  const unknown = redactEvaluationForRole(raw, 'RANDOM_ROLE');
  assert.equal(omitted.ecoDetail, undefined);
  assert.equal(unknown.ecoDetail, undefined);
  assert.equal(omitted.privacyRedacted, true);
});

test('redactProfileForRole strips mostRecentCountry, allCountries, and usPersonStatus for non-ECO', () => {
  const safe = redactProfileForRole(DR_WEI_CHEN, 'ENGINEER');
  assert.equal(safe.displayName, 'Dr. Wei Chen');
  assert.equal(safe.mostRecentCountry, undefined);
  assert.equal(safe.allCountries, undefined);
  assert.equal(safe.usPersonStatus, undefined);
  assert.equal(safe.privacyRedacted, true);

  const eco = redactProfileForRole(DR_WEI_CHEN, 'ECO');
  assert.equal(eco.mostRecentCountry, 'CA');
  assert.deepEqual(eco.allCountries, ['CA', 'CN']);
});

test('redactClearedEngineersForRole emits zero country PII for MCP and ENGINEER roles', () => {
  const cleared = findClearedEngineers({ regime: 'EAR', controlCode: '3E001' }, [DR_WEI_CHEN], REF_DATE);
  const redacted = redactClearedEngineersForRole(cleared, 'MCP');
  const serialized = JSON.stringify(redacted);

  assert.equal(redacted.length, 1);
  assert.equal(redacted[0].memberId, 'demo-wei-chen');
  assert.equal(redacted[0].privacyRedacted, true);
  assert.equal(serialized.includes('"CA"'), false);
  assert.equal(serialized.includes('"CN"'), false);
});
