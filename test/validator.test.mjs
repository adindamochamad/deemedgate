import assert from 'node:assert/strict';
import test from 'node:test';
import { verifyAuditReceipt } from '../src/core/audit.js';
import { evaluateWorkflowTransition } from '../src/handlers/workflowValidator.js';

const REF_DATE = '2026-12-20T12:00:00.000Z';

const DR_WEI_CHEN = {
  memberId: 'demo-wei-chen',
  displayName: 'Dr. Wei Chen',
  usPersonStatus: 'FOREIGN_PERSON',
  mostRecentCountry: 'CA',
  allCountries: ['CA', 'CN'],
  authorizations: [],
  verifiedByEco: true,
};

const MARCUS_VANCE = {
  memberId: 'demo-marcus-vance',
  displayName: 'Marcus Vance',
  usPersonStatus: 'US_CITIZEN',
  mostRecentCountry: 'US',
  allCountries: ['US'],
  authorizations: [],
  verifiedByEco: true,
};

function makeDeps({
  effectiveClassification,
  inheritedFrom = null,
  demoAssigneeId = null,
  jiraAssigneeId = null,
  profiles = {},
  auditSink = [],
}) {
  return {
    referenceDate: REF_DATE,
    async resolveIssueEffectiveControl(issueKey) {
      return {
        issue: {
          key: issueKey,
          fields: {
            assignee: jiraAssigneeId ? { accountId: jiraAssigneeId } : null,
          },
        },
        effectiveClassification,
        inheritedFrom,
        inheritanceChain: [],
      };
    },
    async getEffectiveCache() {
      return { effectiveClassification, inheritedFrom, inheritanceChain: [] };
    },
    async getDemoAssignee() {
      return demoAssigneeId ? { memberId: demoAssigneeId } : null;
    },
    async getProfileSecret(id) {
      return profiles[id] || null;
    },
    async getIssue(issueKey) {
      return {
        key: issueKey,
        fields: {
          assignee: jiraAssigneeId ? { accountId: jiraAssigneeId } : null,
        },
      };
    },
    async appendAuditReceipt(receipt) {
      auditSink.push(receipt);
      return receipt;
    },
  };
}

test('Workflow Validator HARD-BLOCKS ITAR USML-IV transition for Dr. Wei Chen and leaks ZERO citizenship PII', async () => {
  const audits = [];
  const res = await evaluateWorkflowTransition(
    {
      issue: { key: 'AERO-2' },
      user: { accountId: 'eco-admin-1' },
    },
    makeDeps({
      effectiveClassification: { regime: 'ITAR', controlCode: 'USML-IV' },
      demoAssigneeId: 'demo-wei-chen',
      profiles: { 'demo-wei-chen': DR_WEI_CHEN },
      auditSink: audits,
    }),
  );

  assert.equal(res.result, false);
  assert.match(res.errorMessage, /DeemedGate BLOCKED/);
  assert.match(res.errorMessage, /PROHIBITED/);
  assert.match(res.errorMessage, /USML-IV/);
  assert.match(res.errorMessage, /1,271,078/);
  // Privacy redaction check (8 U.S.C. §1324b)
  assert.equal(res.errorMessage.includes('China'), false);
  assert.equal(res.errorMessage.includes('PRC'), false);
  assert.equal(res.errorMessage.includes('Canada'), false);

  assert.equal(audits.length, 1);
  assert.equal(audits[0].action, 'TRANSITION_BLOCKED');
  assert.equal(verifyAuditReceipt(audits[0]), true);
});

test('Workflow Validator ALLOWS EAR ECCN 3E001 transition for same Dr. Wei Chen (15 CFR §734.13(b))', async () => {
  const audits = [];
  const res = await evaluateWorkflowTransition(
    {
      issue: { key: 'AERO-1' },
      user: { accountId: 'eco-admin-1' },
    },
    makeDeps({
      effectiveClassification: { regime: 'EAR', controlCode: '3E001', reasonForControl: ['NS1', 'AT1'] },
      demoAssigneeId: 'demo-wei-chen',
      profiles: { 'demo-wei-chen': DR_WEI_CHEN },
      auditSink: audits,
    }),
  );

  assert.equal(res.result, true);
  assert.equal(audits.length, 1);
  assert.equal(audits[0].action, 'TRANSITION_ALLOWED');
});

test('Workflow Validator ALLOWS ITAR USML-IV once reassigned to Marcus Vance (US Person)', async () => {
  const res = await evaluateWorkflowTransition(
    {
      issue: { key: 'AERO-2' },
      user: { accountId: 'eco-admin-1' },
    },
    makeDeps({
      effectiveClassification: { regime: 'ITAR', controlCode: 'USML-IV' },
      demoAssigneeId: 'demo-marcus-vance',
      profiles: { 'demo-marcus-vance': MARCUS_VANCE },
    }),
  );

  assert.equal(res.result, true);
});

test('Workflow Validator respects modifiedFields.assignee changed on Jira transition screen', async () => {
  // Currently Marcus Vance (allowed), but user tries changing assignee to unverified user on transition screen -> MUST BLOCK!
  const res = await evaluateWorkflowTransition(
    {
      issue: { key: 'AERO-2' },
      user: { accountId: 'eco-admin-1' },
      modifiedFields: {
        assignee: { accountId: 'unknown-jira-user-999' },
      },
    },
    makeDeps({
      effectiveClassification: { regime: 'ITAR', controlCode: 'USML-IV' },
      demoAssigneeId: 'demo-marcus-vance',
      profiles: { 'demo-marcus-vance': MARCUS_VANCE },
    }),
  );

  assert.equal(res.result, false);
  assert.match(res.errorMessage, /UNVERIFIED/);
});

test('Workflow Validator HARD-BLOCKS unmarked child inheriting ECCN 3E001 when assigned to unverified contractor', async () => {
  const res = await evaluateWorkflowTransition(
    {
      issue: { key: 'AERO-3' },
      user: { accountId: 'eco-admin-1' },
    },
    makeDeps({
      effectiveClassification: { regime: 'EAR', controlCode: '3E001', reasonForControl: ['NS1', 'AT1'] },
      inheritedFrom: { sourceType: 'PARENT_EPIC', sourceKey: 'AERO-1' },
      demoAssigneeId: 'demo-unverified-contractor',
      profiles: {
        'demo-unverified-contractor': {
          memberId: 'demo-unverified-contractor',
          displayName: 'Alex Mercer',
          usPersonStatus: 'FOREIGN_PERSON',
          mostRecentCountry: 'DE',
          allCountries: ['DE'],
          authorizations: [],
          verifiedByEco: false,
        },
      },
    }),
  );

  assert.equal(res.result, false);
  assert.match(res.errorMessage, /Inherited from AERO-1/);
  assert.match(res.errorMessage, /UNVERIFIED/);
});

test('Workflow Validator ALLOWS Uncontrolled and Fundamental Research (§734.8) issues without blocking', async () => {
  const resUncontrolled = await evaluateWorkflowTransition(
    { issue: { key: 'AERO-99' } },
    makeDeps({
      effectiveClassification: { regime: 'UNCONTROLLED', controlCode: 'UNCONTROLLED' },
      jiraAssigneeId: 'someone-unverified',
    }),
  );
  const resExcluded = await evaluateWorkflowTransition(
    { issue: { key: 'AERO-5' } },
    makeDeps({
      effectiveClassification: { regime: 'EXCLUDED', controlCode: '734.8' },
      jiraAssigneeId: 'someone-unverified',
    }),
  );

  assert.equal(resUncontrolled.result, true);
  assert.equal(resExcluded.result, true);
});
