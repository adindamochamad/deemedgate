import { createAuditReceipt } from '../core/audit.js';
import { evaluateDeemedExport } from '../core/engine.js';
import { resolveIssueEffectiveControl } from '../jira/graphResolver.js';
import { setHoldLabel } from '../jira/jiraClient.js';
import {
  appendAuditReceipt,
  getDemoAssignee,
  getProfileSecret,
} from '../storage/store.js';

/**
 * Forge trigger (`avi:jira:updated:issue`) handler.
 * Automatically re-evaluates effective deemed export compliance when an issue's
 * assignee, parent, or links change, and keeps the `deemed-export-hold` label in sync.
 */
export async function onIssueUpdated(event) {
  const issueKey = event?.issue?.key;
  if (!issueKey) return;

  // Prevent infinite trigger loops when DeemedGate itself adds/removes `deemed-export-hold`
  const changelogItems = event?.changelog?.items || [];
  if (changelogItems.length > 0) {
    const onlyLabelsChanged = changelogItems.every((item) => item?.field === 'labels');
    if (onlyLabelsChanged) {
      return;
    }
  }

  const projectKey = issueKey.split('-')[0] || 'UNKNOWN';
  const actorAccountId = event?.atlassianId || event?.user?.accountId || 'jira-trigger';

  const resolved = await resolveIssueEffectiveControl(issueKey, {
    allowTeamworkGraph: false,
    writeCache: true,
  });

  const effectiveClassification = resolved.effectiveClassification;
  const issue = resolved.issue;
  const existingLabels = issue?.fields?.labels || [];

  // Uncontrolled or excluded tickets should never carry a hold label
  if (
    !effectiveClassification ||
    effectiveClassification.regime === 'UNCONTROLLED' ||
    effectiveClassification.regime === 'EXCLUDED'
  ) {
    await setHoldLabel(issueKey, false, existingLabels);
    return;
  }

  // If the real Jira assignee was explicitly changed in this event, evaluate that assignee;
  // otherwise respect any active demo assignee binding before falling back to Jira assignee.
  const assigneeChanged = changelogItems.some((item) => item?.field === 'assignee');
  let targetAssigneeId = null;

  if (assigneeChanged) {
    targetAssigneeId = issue?.fields?.assignee?.accountId || null;
  } else {
    const demoBinding = await getDemoAssignee(issueKey);
    targetAssigneeId = demoBinding?.memberId || issue?.fields?.assignee?.accountId || null;
  }

  const assigneeProfile = targetAssigneeId ? await getProfileSecret(targetAssigneeId) : null;

  const evaluation = evaluateDeemedExport({
    issueKey,
    classification: effectiveClassification,
    inheritedFrom: resolved.inheritedFrom,
    inheritanceChain: resolved.inheritanceChain,
    assigneeAccountId: targetAssigneeId,
    assigneeProfile,
  });

  const shouldHold = !evaluation.allowed;
  const labelResult = await setHoldLabel(issueKey, shouldHold, existingLabels);

  if (shouldHold || labelResult.changed) {
    const receipt = createAuditReceipt({
      projectKey,
      issueKey,
      action: 'AUTO_ASSIGN_CHECK',
      actorAccountId,
      assigneeRef: targetAssigneeId || 'unassigned',
      regime: evaluation.effectiveClassification.regime,
      controlCode: evaluation.effectiveClassification.controlCode,
      verdict: evaluation.verdict,
      statutoryPenaltyMaxUsd: evaluation.statutoryPenaltyMaxUsd,
      statuteCitations: evaluation.statuteCitations,
      timestamp: evaluation.evaluatedAt,
    });
    await appendAuditReceipt(receipt);
  }
}
