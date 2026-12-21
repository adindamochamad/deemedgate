import { evaluateDeemedExport, findClearedEngineers } from '../core/engine.js';
import {
  redactClearedEngineersForRole,
  redactEvaluationForRole,
} from '../core/redaction.js';
import { getControlCode, getCountry } from '../core/regulations.js';
import { resolveIssueEffectiveControl } from '../jira/graphResolver.js';
import { searchProjectIssues } from '../jira/jiraClient.js';
import {
  getAllProfiles,
  getDemoAssignee,
  getProfileSecret,
} from '../storage/store.js';

function extractInputs(payload) {
  if (!payload || typeof payload !== 'object') return {};
  return payload.inputs && typeof payload.inputs === 'object' ? payload.inputs : payload;
}

/**
 * MCP Tool 1: `check-deemed-export`
 * Deterministically evaluates a Jira work item (with inherited Epic/link/Confluence controls)
 * and returns a privacy-redacted (8 U.S.C. §1324b) verdict for AI agents.
 */
export async function mcpCheckDeemedExport(payload, context) {
  const { issueKey, candidateAccountId } = extractInputs(payload);
  if (!issueKey) {
    return { error: 'issueKey is required (e.g., AERO-2).' };
  }

  const normalizedKey = String(issueKey).trim().toUpperCase();
  const resolved = await resolveIssueEffectiveControl(normalizedKey, {
    cloudId: context?.cloudId || null,
    allowTeamworkGraph: true,
    writeCache: true,
  });

  if (!resolved.issue) {
    return { error: `Jira issue ${normalizedKey} was not found or is inaccessible.` };
  }

  let targetAssigneeId = candidateAccountId ? String(candidateAccountId).trim() : null;
  if (!targetAssigneeId) {
    const demoBinding = await getDemoAssignee(normalizedKey);
    targetAssigneeId = demoBinding?.memberId || resolved.issue.fields?.assignee?.accountId || null;
  }

  const assigneeProfile = targetAssigneeId ? await getProfileSecret(targetAssigneeId) : null;

  const rawEvaluation = evaluateDeemedExport({
    issueKey: normalizedKey,
    classification: resolved.effectiveClassification,
    inheritedFrom: resolved.inheritedFrom,
    inheritanceChain: resolved.inheritanceChain,
    assigneeAccountId: targetAssigneeId,
    assigneeProfile,
  });

  const redacted = redactEvaluationForRole(rawEvaluation, 'MCP');

  return {
    tool: 'check-deemed-export',
    issueKey: normalizedKey,
    summary: resolved.issue.fields?.summary || '',
    evaluatedAssigneeRef: targetAssigneeId || 'unassigned',
    evaluatedAssigneeName:
      assigneeProfile?.displayName ||
      resolved.issue.fields?.assignee?.displayName ||
      (targetAssigneeId ? 'Unverified User' : 'Unassigned'),
    graphSource: resolved.graphSource,
    ...redacted,
  };
}

/**
 * MCP Tool 2: `find-cleared-engineers`
 * Lists engineers legally cleared to work on a Jira issue without exposing citizenship PII.
 */
export async function mcpFindClearedEngineers(payload, context) {
  const { issueKey } = extractInputs(payload);
  if (!issueKey) {
    return { error: 'issueKey is required (e.g., AERO-2).' };
  }

  const normalizedKey = String(issueKey).trim().toUpperCase();
  const resolved = await resolveIssueEffectiveControl(normalizedKey, {
    cloudId: context?.cloudId || null,
    allowTeamworkGraph: true,
    writeCache: true,
  });

  if (!resolved.issue) {
    return { error: `Jira issue ${normalizedKey} was not found or is inaccessible.` };
  }

  const roster = await getAllProfiles();
  const cleared = findClearedEngineers(resolved.effectiveClassification, roster);
  const redactedList = redactClearedEngineersForRole(cleared, 'MCP');

  return {
    tool: 'find-cleared-engineers',
    issueKey: normalizedKey,
    summary: resolved.issue.fields?.summary || '',
    effectiveClassification: resolved.effectiveClassification,
    inheritedFrom: resolved.inheritedFrom,
    clearedCount: redactedList.length,
    clearedEngineers: redactedList,
    privacyRedacted: true,
    redactionStatute: '8 U.S.C. §1324b',
  };
}

/**
 * MCP Tool 3: `audit-project-exposure`
 * Audits all classified / inherited work items in a Jira project for deemed export exposure.
 */
export async function mcpAuditProjectExposure(payload, context) {
  const { projectKey } = extractInputs(payload);
  if (!projectKey) {
    return { error: 'projectKey is required (e.g., AERO).' };
  }

  const normalizedProject = String(projectKey).trim().toUpperCase();
  const [issues, roster] = await Promise.all([
    searchProjectIssues(normalizedProject, 50),
    getAllProfiles(),
  ]);

  const rosterMap = new Map(roster.map((p) => [p.memberId, p]));
  const items = [];
  let controlledCount = 0;
  let blockedCount = 0;
  let warningCount = 0;
  let unverifiedCount = 0;
  let totalExposureUsd = 0;

  for (const issue of issues) {
    const resolved = await resolveIssueEffectiveControl(issue, {
      cloudId: context?.cloudId || null,
      allowTeamworkGraph: false,
      writeCache: true,
    });

    const eff = resolved.effectiveClassification;
    if (!eff || eff.regime === 'UNCONTROLLED') continue;

    controlledCount += 1;
    const demoBinding = await getDemoAssignee(issue.key);
    const assigneeId = demoBinding?.memberId || issue.fields?.assignee?.accountId || null;
    const profile = assigneeId ? rosterMap.get(assigneeId) || null : null;

    const rawEval = evaluateDeemedExport({
      issueKey: issue.key,
      classification: eff,
      inheritedFrom: resolved.inheritedFrom,
      inheritanceChain: resolved.inheritanceChain,
      assigneeAccountId: assigneeId,
      assigneeProfile: profile,
    });
    const safeEval = redactEvaluationForRole(rawEval, 'MCP');

    if (!safeEval.allowed) {
      blockedCount += 1;
      totalExposureUsd += safeEval.statutoryPenaltyMaxUsd;
    }
    if (safeEval.verdict === 'CLEAR_WITH_WARNING') warningCount += 1;
    if (safeEval.verdict === 'UNVERIFIED') unverifiedCount += 1;

    items.push({
      issueKey: issue.key,
      summary: issue.fields?.summary || '',
      status: issue.fields?.status?.name || '',
      regime: eff.regime,
      controlCode: eff.controlCode,
      inheritedFrom: resolved.inheritedFrom?.sourceKey || null,
      assigneeName:
        profile?.displayName ||
        issue.fields?.assignee?.displayName ||
        (assigneeId ? 'Unverified User' : 'Unassigned'),
      verdict: safeEval.verdict,
      allowed: safeEval.allowed,
      statutoryPenaltyMaxUsd: safeEval.statutoryPenaltyMaxUsd,
      daysUntilLicenseExpiry: safeEval.daysUntilLicenseExpiry ?? null,
      publicReason: safeEval.publicReason,
    });
  }

  return {
    tool: 'audit-project-exposure',
    projectKey: normalizedProject,
    scannedIssues: issues.length,
    controlledCount,
    blockedCount,
    warningCount,
    unverifiedCount,
    totalExposureUsd,
    items,
    privacyRedacted: true,
    redactionStatute: '8 U.S.C. §1324b',
  };
}

/**
 * MCP Tool 4: `explain-regime-rule`
 * Pure statutory simulator comparing EAR (15 CFR §734.13 most-recent nationality)
 * vs ITAR (22 CFR §120.50 all current & historical nationalities) on hypothetical inputs.
 */
export async function mcpExplainRegimeRule(payload) {
  const { controlCode, mostRecentCountry, priorCountriesCsv } = extractInputs(payload);
  if (!controlCode || !mostRecentCountry) {
    return {
      error: 'Both controlCode (e.g., 3E001 or USML-IV) and mostRecentCountry (ISO-2, e.g., CA) are required.',
    };
  }

  const normalizedCode = String(controlCode).trim().toUpperCase();
  const catalog = getControlCode(normalizedCode);
  if (!catalog) {
    return {
      error: `Unknown controlCode "${normalizedCode}". Supported examples: 3E001, 4E001, 5E002, 6E001, 9E003, USML-IV, USML-VIII, USML-XV, EAR99, 734.8.`,
    };
  }

  const recentCode = String(mostRecentCountry).trim().toUpperCase();
  const recentCountryObj = getCountry(recentCode);
  if (!recentCountryObj) {
    return { error: `Unrecognized ISO-2 country code "${recentCode}".` };
  }

  const priorCodes = String(priorCountriesCsv || '')
    .split(',')
    .map((s) => s.trim().toUpperCase())
    .filter(Boolean);

  const allCountries = [...new Set([recentCode, ...priorCodes])];

  const hypotheticalProfile = {
    memberId: 'hypothetical-rule-simulation',
    displayName: 'Hypothetical Profile',
    usPersonStatus: recentCode === 'US' ? 'US_CITIZEN' : 'FOREIGN_PERSON',
    mostRecentCountry: recentCode,
    allCountries,
    authorizations: [],
    verifiedByEco: true,
  };

  const targetEval = evaluateDeemedExport({
    issueKey: 'RULE-SIMULATION',
    classification: {
      regime: catalog.regime,
      controlCode: catalog.code,
      title: catalog.title,
      reasonForControl: catalog.reasonForControl,
    },
    assigneeAccountId: hypotheticalProfile.memberId,
    assigneeProfile: hypotheticalProfile,
  });

  // Also compute side-by-side EAR (3E001) vs ITAR (USML-IV) contrast when applicable
  const earComparison = evaluateDeemedExport({
    issueKey: 'RULE-SIMULATION-EAR',
    classification: { regime: 'EAR', controlCode: '3E001' },
    assigneeAccountId: hypotheticalProfile.memberId,
    assigneeProfile: hypotheticalProfile,
  });
  const itarComparison = evaluateDeemedExport({
    issueKey: 'RULE-SIMULATION-ITAR',
    classification: { regime: 'ITAR', controlCode: 'USML-IV' },
    assigneeAccountId: hypotheticalProfile.memberId,
    assigneeProfile: hypotheticalProfile,
  });

  return {
    tool: 'explain-regime-rule',
    controlCode: catalog.code,
    regime: catalog.regime,
    title: catalog.title,
    evaluatedInput: {
      mostRecentCountry: recentCode,
      allCountries,
    },
    outcome: {
      verdict: targetEval.verdict,
      allowed: targetEval.allowed,
      statutoryPenaltyMaxUsd: targetEval.statutoryPenaltyMaxUsd,
      statuteCitations: targetEval.statuteCitations,
      evaluatedRule: targetEval.ecoDetail?.evaluatedRule,
      countriesEvaluated: targetEval.ecoDetail?.countriesEvaluated,
      triggeringCountries: targetEval.ecoDetail?.triggeringCountries,
      triggeredControlReasons: targetEval.ecoDetail?.triggeredControlReasons,
      explanation: targetEval.publicReason,
    },
    statutoryContrast: {
      earRule: '15 CFR §734.13(b) evaluates ONLY the most recent country of citizenship or permanent residency.',
      ear3E001Verdict: earComparison.verdict,
      itarRule: '22 CFR §120.50(b) evaluates ALL current and historical countries of citizenship or permanent residency (including §126.1 proscribed countries).',
      itarUsmlIvVerdict: itarComparison.verdict,
      hasDualNationalDivergence: earComparison.allowed !== itarComparison.allowed,
    },
  };
}
