import { createAuditReceipt } from '../core/audit.js';
import { evaluateDeemedExport } from '../core/engine.js';
import { redactEvaluationForRole } from '../core/redaction.js';
import { resolveIssueEffectiveControl } from '../jira/graphResolver.js';
import { getIssue } from '../jira/jiraClient.js';
import {
  appendAuditReceipt,
  getDemoAssignee,
  getEffectiveCache,
  getProfileSecret,
} from '../storage/store.js';

/**
 * Dependency-injectable core workflow validator handler for deterministic testing & production use.
 */
export async function evaluateWorkflowTransition(args = {}, deps = {}) {
  const issueKey = args?.issue?.key;
  if (!issueKey) {
    return { result: true };
  }

  const projectKey = issueKey.split('-')[0] || 'UNKNOWN';
  const actorAccountId = args?.user?.accountId || args?.context?.accountId || 'jira-workflow';

  // 1. Resolve effective classification (live Jira hierarchy/links + KVS cache fallback)
  let effectiveData = null;
  let liveIssue = null;
  try {
    effectiveData = await deps.resolveIssueEffectiveControl(issueKey, {
      allowTeamworkGraph: false,
      writeCache: true,
    });
    liveIssue = effectiveData?.issue || null;
  } catch {
    effectiveData = await deps.getEffectiveCache(issueKey);
  }

  const effectiveClassification = effectiveData?.effectiveClassification || null;
  if (
    !effectiveClassification ||
    effectiveClassification.regime === 'UNCONTROLLED' ||
    effectiveClassification.regime === 'EXCLUDED'
  ) {
    return { result: true };
  }

  // 2. Determine target assignee (modifiedFields.assignee takes priority, then demo binding, then Jira assignee)
  let targetAssigneeId = null;
  let modifiedAssigneePresent = false;

  if (args?.modifiedFields && Object.prototype.hasOwnProperty.call(args.modifiedFields, 'assignee')) {
    modifiedAssigneePresent = true;
    const modVal = args.modifiedFields.assignee;
    targetAssigneeId = typeof modVal === 'string' ? modVal : modVal?.accountId || null;
  }

  if (!modifiedAssigneePresent) {
    const demoBinding = await deps.getDemoAssignee(issueKey);
    if (demoBinding?.memberId) {
      targetAssigneeId = demoBinding.memberId;
    } else {
      if (!liveIssue && deps.getIssue) {
        try {
          liveIssue = await deps.getIssue(issueKey);
        } catch {
          liveIssue = null;
        }
      }
      targetAssigneeId = liveIssue?.fields?.assignee?.accountId || null;
    }
  }

  // 3. Load ECO-verified clearance profile (fail-closed if missing on assigned controlled ticket)
  const assigneeProfile = targetAssigneeId ? await deps.getProfileSecret(targetAssigneeId) : null;

  const rawEvaluation = evaluateDeemedExport({
    issueKey,
    classification: effectiveClassification,
    inheritedFrom: effectiveData?.inheritedFrom || null,
    inheritanceChain: effectiveData?.inheritanceChain || [],
    assigneeAccountId: targetAssigneeId,
    assigneeProfile,
    referenceDate: deps.referenceDate || new Date(),
  });

  // Always redact before surfacing messages to Jira transition UI (8 U.S.C. §1324b)
  const redacted = redactEvaluationForRole(rawEvaluation, 'ENGINEER');

  // 4. Persist tamper-evident SHA-256 audit receipt (best-effort so audit never crashes transition)
  try {
    const receipt = createAuditReceipt({
      projectKey,
      issueKey,
      action: redacted.allowed ? 'TRANSITION_ALLOWED' : 'TRANSITION_BLOCKED',
      actorAccountId,
      assigneeRef: targetAssigneeId || 'unassigned',
      regime: redacted.effectiveClassification.regime,
      controlCode: redacted.effectiveClassification.controlCode,
      verdict: redacted.verdict,
      statutoryPenaltyMaxUsd: redacted.statutoryPenaltyMaxUsd,
      statuteCitations: redacted.statuteCitations,
      timestamp: redacted.evaluatedAt,
    });
    await deps.appendAuditReceipt(receipt);
  } catch {
    // Non-fatal: enforcement verdict remains deterministic even if audit storage hiccups
  }

  if (!redacted.allowed) {
    const penaltyStr = `$${redacted.statutoryPenaltyMaxUsd.toLocaleString('en-US')}`;
    const inheritSuffix = redacted.inheritedFrom
      ? ` [Inherited from ${redacted.inheritedFrom.sourceKey}]`
      : '';
    const citationsStr = (redacted.statuteCitations || []).join(', ');
    const errorMessage =
      `[DeemedGate BLOCKED — ${redacted.verdict} | ${redacted.effectiveClassification.regime} ${redacted.effectiveClassification.controlCode}${inheritSuffix}] ` +
      `${redacted.publicReason} Max civil penalty: ${penaltyStr} (${citationsStr}). ` +
      `Open the DeemedGate Export Control panel to reassign to a cleared engineer.`;

    return {
      result: false,
      errorMessage,
    };
  }

  return { result: true };
}

/**
 * Forge jira:workflowValidator production entry point.
 */
export async function validateTransition(args) {
  return evaluateWorkflowTransition(args, {
    resolveIssueEffectiveControl,
    getEffectiveCache,
    getDemoAssignee,
    getProfileSecret,
    getIssue,
    appendAuditReceipt,
  });
}
