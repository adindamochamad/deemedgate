import { evaluateDeemedExport } from '../core/engine.js';
import {
  redactEvaluationForRole,
  redactProfileForRole,
} from '../core/redaction.js';
import {
  CONTROL_CODES,
  COUNTRIES,
  LICENSE_EXPIRY_WARNING_DAYS,
} from '../core/regulations.js';
import {
  mcpAuditProjectExposure,
  mcpCheckDeemedExport,
  mcpExplainRegimeRule,
  mcpFindClearedEngineers,
} from '../handlers/mcpActions.js';
import { resolveIssueEffectiveControl } from '../jira/graphResolver.js';
import {
  getAssignableUsers,
  searchProjectIssues,
} from '../jira/jiraClient.js';
import {
  deleteProfile,
  getAllProfiles,
  getDemoAssignee,
  getDemoState,
  getProfileSecret,
  isEcoAdmin,
  listAuditReceipts,
  saveProfileSecret,
} from '../storage/store.js';
import { resetDemoProgram, seedDemoProgram } from './demoSeeder.js';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function countExpiringLicenses(roster) {
  const nowMs = Date.now();
  let count = 0;
  for (const profile of roster || []) {
    for (const auth of profile.authorizations || []) {
      const expMs = Date.parse(auth.expiresAt || '');
      if (Number.isNaN(expMs)) continue;
      const days = Math.ceil((expMs - nowMs) / MS_PER_DAY);
      if (days >= 0 && days <= LICENSE_EXPIRY_WARNING_DAYS) {
        count += 1;
      }
    }
  }
  return count;
}

export async function handleGetProjectTowerData(req) {
  const { payload = {}, context = {} } = req;
  const projectKey = String(
    payload.projectKey || context?.extension?.project?.key || '',
  )
    .trim()
    .toUpperCase();
  const callerAccountId = context?.accountId || '';

  if (!projectKey) {
    return { error: 'No Jira project key in context.' };
  }

  const [isEco, issues, roster, auditReceipts, demoState, assignableUsers] = await Promise.all([
    isEcoAdmin(callerAccountId),
    searchProjectIssues(projectKey, 50),
    getAllProfiles(),
    listAuditReceipts(projectKey, 50),
    getDemoState(projectKey),
    getAssignableUsers(projectKey),
  ]);

  const effectiveRole = isEco && payload.viewMode !== 'ENGINEER' ? 'ECO' : 'ENGINEER';
  const rosterMap = new Map(roster.map((p) => [p.memberId, p]));

  // Evaluate project issues in parallel for fast Control Tower rendering
  const matrixRows = await Promise.all(
    issues.map(async (issue) => {
      const [resolved, demoBinding] = await Promise.all([
        resolveIssueEffectiveControl(issue, {
          cloudId: context?.cloudId || null,
          allowTeamworkGraph: false,
          writeCache: true,
        }),
        getDemoAssignee(issue.key),
      ]);

      const jiraAssignee = issue.fields?.assignee || null;
      const activeAssigneeId = demoBinding?.memberId || jiraAssignee?.accountId || null;
      const profile = activeAssigneeId
        ? rosterMap.get(activeAssigneeId) || (await getProfileSecret(activeAssigneeId))
        : null;

      const rawEval = evaluateDeemedExport({
        issueKey: issue.key,
        classification: resolved.effectiveClassification,
        inheritedFrom: resolved.inheritedFrom,
        inheritanceChain: resolved.inheritanceChain,
        assigneeAccountId: activeAssigneeId,
        assigneeProfile: profile,
      });

      const evaluation = redactEvaluationForRole(rawEval, effectiveRole);

      return {
        issueKey: issue.key,
        summary: issue.fields?.summary || '',
        statusName: issue.fields?.status?.name || '',
        issueTypeName: issue.fields?.issuetype?.name || '',
        labels: issue.fields?.labels || [],
        assigneeId: activeAssigneeId,
        assigneeName:
          profile?.displayName ||
          jiraAssignee?.displayName ||
          (activeAssigneeId ? 'Unverified User' : 'Unassigned'),
        isDemoAssignee: Boolean(demoBinding?.memberId),
        regime: evaluation.effectiveClassification.regime,
        controlCode: evaluation.effectiveClassification.controlCode,
        inheritedFrom: evaluation.inheritedFrom,
        graphSource: resolved.graphSource,
        verdict: evaluation.verdict,
        allowed: evaluation.allowed,
        statutoryPenaltyMaxUsd: evaluation.statutoryPenaltyMaxUsd,
        daysUntilLicenseExpiry: evaluation.daysUntilLicenseExpiry ?? null,
        publicReason: evaluation.publicReason,
        statuteCitations: evaluation.statuteCitations,
        ecoDetail: evaluation.ecoDetail || null,
      };
    }),
  );

  let controlledCount = 0;
  let blockedCount = 0;
  let warningCount = 0;
  let unverifiedCount = 0;
  let totalExposureUsd = 0;

  for (const row of matrixRows) {
    if (row.regime !== 'UNCONTROLLED') controlledCount += 1;
    if (!row.allowed) {
      blockedCount += 1;
      totalExposureUsd += row.statutoryPenaltyMaxUsd;
    }
    if (row.verdict === 'CLEAR_WITH_WARNING') warningCount += 1;
    if (row.verdict === 'UNVERIFIED') unverifiedCount += 1;
  }

  const expiringLicensesCount = countExpiringLicenses(roster);

  return {
    projectKey,
    isEco,
    effectiveRole,
    demoState,
    kpis: {
      totalIssues: matrixRows.length,
      controlledCount,
      blockedCount,
      warningCount,
      unverifiedCount,
      expiringLicensesCount,
      totalExposureUsd,
    },
    matrix: matrixRows,
    roster: roster.map((p) => redactProfileForRole(p, effectiveRole)),
    auditReceipts,
    assignableUsers: assignableUsers.map((u) => ({
      accountId: u.accountId,
      displayName: u.displayName,
      emailAddress: u.emailAddress || '',
    })),
    countries: Object.values(COUNTRIES),
    controlCodes: Object.values(CONTROL_CODES),
  };
}

export async function handleSaveRosterProfile(req) {
  const { payload = {}, context = {} } = req;
  const callerAccountId = context?.accountId || '';
  const eco = await isEcoAdmin(callerAccountId);
  if (!eco) {
    return { error: 'Only an Export Control Officer (ECO) can edit clearance profiles.' };
  }
  const saved = await saveProfileSecret(payload.profile);
  return { ok: true, profile: saved };
}

export async function handleDeleteRosterProfile(req) {
  const { payload = {}, context = {} } = req;
  const callerAccountId = context?.accountId || '';
  const eco = await isEcoAdmin(callerAccountId);
  if (!eco) {
    return { error: 'Only an Export Control Officer (ECO) can delete clearance profiles.' };
  }
  await deleteProfile(payload.memberId);
  return { ok: true };
}

export async function handleLoadDemoProgram(req) {
  const { payload = {}, context = {} } = req;
  const projectKey = String(
    payload.projectKey || context?.extension?.project?.key || '',
  )
    .trim()
    .toUpperCase();
  const callerAccountId = context?.accountId || 'eco-user';

  const demoState = await seedDemoProgram(projectKey, callerAccountId);
  return { ok: true, demoState };
}

export async function handleResetDemoProgram(req) {
  const { payload = {}, context = {} } = req;
  const projectKey = String(
    payload.projectKey || context?.extension?.project?.key || '',
  )
    .trim()
    .toUpperCase();

  const result = await resetDemoProgram(projectKey);
  return { ok: true, ...result };
}

export async function handleRunMcpInspectorTool(req) {
  const { payload = {}, context = {} } = req;
  const toolName = payload.toolName;
  const inputs = payload.inputs || {};

  switch (toolName) {
    case 'check-deemed-export':
      return { ok: true, result: await mcpCheckDeemedExport(inputs, context) };
    case 'find-cleared-engineers':
      return { ok: true, result: await mcpFindClearedEngineers(inputs, context) };
    case 'audit-project-exposure':
      return { ok: true, result: await mcpAuditProjectExposure(inputs, context) };
    case 'explain-regime-rule':
      return { ok: true, result: await mcpExplainRegimeRule(inputs) };
    default:
      return { error: `Unknown MCP tool "${toolName}"` };
  }
}
