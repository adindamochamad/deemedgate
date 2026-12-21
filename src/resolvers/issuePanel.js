import { createAuditReceipt } from '../core/audit.js';
import {
  evaluateDeemedExport,
  findClearedEngineers,
  normalizeClassification,
} from '../core/engine.js';
import {
  redactClearedEngineersForRole,
  redactEvaluationForRole,
  redactProfileForRole,
} from '../core/redaction.js';
import { CONTROL_CODES, getControlCode } from '../core/regulations.js';
import { resolveIssueEffectiveControl } from '../jira/graphResolver.js';
import {
  assignIssue,
  postComplianceReceiptComment,
  setHoldLabel,
} from '../jira/jiraClient.js';
import {
  appendAuditReceipt,
  deleteIssueClassification,
  getAllProfiles,
  getDemoAssignee,
  getDemoState,
  getProfileSecret,
  isEcoAdmin,
  setDemoAssignee,
  setIssueClassification,
} from '../storage/store.js';

function resolveEffectiveRole(isEco, requestedViewMode) {
  if (!isEco) return 'ENGINEER';
  return requestedViewMode === 'ENGINEER' ? 'ENGINEER' : 'ECO';
}

export async function handleGetIssuePanelData(req) {
  const { payload = {}, context = {} } = req;
  const issueKey = payload.issueKey || context?.extension?.issue?.key;
  const projectKey =
    payload.projectKey ||
    context?.extension?.project?.key ||
    (issueKey ? issueKey.split('-')[0] : '');
  const callerAccountId = context?.accountId || '';

  if (!issueKey) {
    return { error: 'No Jira issue key in context.' };
  }

  const [isEco, resolved, roster, demoBinding, demoState] = await Promise.all([
    isEcoAdmin(callerAccountId),
    resolveIssueEffectiveControl(issueKey, {
      cloudId: context?.cloudId || null,
      allowTeamworkGraph: true,
      writeCache: true,
    }),
    getAllProfiles(),
    getDemoAssignee(issueKey),
    projectKey ? getDemoState(projectKey) : Promise.resolve(null),
  ]);

  const effectiveRole = resolveEffectiveRole(isEco, payload.viewMode);
  const issue = resolved.issue;
  const jiraAssignee = issue?.fields?.assignee || null;

  const activeAssigneeId = demoBinding?.memberId || jiraAssignee?.accountId || null;
  const isDemoAssignee = Boolean(demoBinding?.memberId);
  const assigneeProfile = activeAssigneeId
    ? roster.find((p) => p.memberId === activeAssigneeId) || (await getProfileSecret(activeAssigneeId))
    : null;

  const rawEvaluation = evaluateDeemedExport({
    issueKey,
    classification: resolved.effectiveClassification,
    inheritedFrom: resolved.inheritedFrom,
    inheritanceChain: resolved.inheritanceChain,
    assigneeAccountId: activeAssigneeId,
    assigneeProfile,
  });

  const evaluation = redactEvaluationForRole(rawEvaluation, effectiveRole);
  const clearedRaw = findClearedEngineers(resolved.effectiveClassification, roster);
  const clearedEngineers = redactClearedEngineersForRole(clearedRaw, effectiveRole);
  const rosterOptions = roster.map((p) => redactProfileForRole(p, effectiveRole));

  return {
    issueKey,
    projectKey,
    summary: issue?.fields?.summary || '',
    statusName: issue?.fields?.status?.name || '',
    labels: issue?.fields?.labels || [],
    isEco,
    effectiveRole,
    hasDemoProgram: Boolean(demoState),
    demoState,
    activeAssignee: {
      memberId: activeAssigneeId,
      displayName:
        assigneeProfile?.displayName ||
        jiraAssignee?.displayName ||
        (activeAssigneeId ? 'Unverified Jira User' : 'Unassigned'),
      department: assigneeProfile?.department || '',
      isDemoAssignee,
      verifiedByEco: Boolean(assigneeProfile?.verifiedByEco),
    },
    directClassification: resolved.directClassification,
    effectiveClassification: resolved.effectiveClassification,
    inheritedFrom: resolved.inheritedFrom,
    inheritanceChain: resolved.inheritanceChain,
    graphSource: resolved.graphSource,
    evaluation,
    clearedEngineers,
    rosterOptions,
    controlCodes: Object.values(CONTROL_CODES),
  };
}

export async function handleSimulateWhatIf(req) {
  const { payload = {}, context = {} } = req;
  const issueKey = payload.issueKey || context?.extension?.issue?.key;
  const candidateMemberId = payload.candidateMemberId;
  const callerAccountId = context?.accountId || '';

  if (!issueKey || !candidateMemberId) {
    return { error: 'issueKey and candidateMemberId are required.' };
  }

  const [isEco, resolved, candidateProfile] = await Promise.all([
    isEcoAdmin(callerAccountId),
    resolveIssueEffectiveControl(issueKey, {
      cloudId: context?.cloudId || null,
      allowTeamworkGraph: false,
      writeCache: false,
    }),
    getProfileSecret(candidateMemberId),
  ]);

  const effectiveRole = resolveEffectiveRole(isEco, payload.viewMode);

  const rawEval = evaluateDeemedExport({
    issueKey,
    classification: resolved.effectiveClassification,
    inheritedFrom: resolved.inheritedFrom,
    inheritanceChain: resolved.inheritanceChain,
    assigneeAccountId: candidateMemberId,
    assigneeProfile: candidateProfile,
  });

  return {
    candidateMemberId,
    candidateName: candidateProfile?.displayName || 'Unverified User',
    evaluation: redactEvaluationForRole(rawEval, effectiveRole),
  };
}

export async function handleReassignToCleared(req) {
  const { payload = {}, context = {} } = req;
  const issueKey = payload.issueKey || context?.extension?.issue?.key;
  const targetMemberId = payload.memberId;
  const callerAccountId = context?.accountId || 'eco-user';

  if (!issueKey || !targetMemberId) {
    return { error: 'issueKey and memberId are required.' };
  }

  const projectKey = issueKey.split('-')[0] || 'UNKNOWN';
  const profile = await getProfileSecret(targetMemberId);
  const isSynthetic = Boolean(profile?.isSynthetic || String(targetMemberId).startsWith('demo-'));

  if (isSynthetic) {
    await setDemoAssignee(issueKey, targetMemberId);
  } else {
    await setDemoAssignee(issueKey, null);
    await assignIssue(issueKey, targetMemberId);
  }

  const resolved = await resolveIssueEffectiveControl(issueKey, {
    cloudId: context?.cloudId || null,
    allowTeamworkGraph: false,
    writeCache: true,
  });

  const rawEval = evaluateDeemedExport({
    issueKey,
    classification: resolved.effectiveClassification,
    inheritedFrom: resolved.inheritedFrom,
    inheritanceChain: resolved.inheritanceChain,
    assigneeAccountId: targetMemberId,
    assigneeProfile: profile,
  });

  await setHoldLabel(issueKey, !rawEval.allowed, resolved.issue?.fields?.labels);

  const receipt = createAuditReceipt({
    projectKey,
    issueKey,
    action: 'MANUAL_VERIFY',
    actorAccountId: callerAccountId,
    assigneeRef: targetMemberId,
    regime: rawEval.effectiveClassification.regime,
    controlCode: rawEval.effectiveClassification.controlCode,
    verdict: rawEval.verdict,
    statutoryPenaltyMaxUsd: rawEval.statutoryPenaltyMaxUsd,
    statuteCitations: rawEval.statuteCitations,
    timestamp: rawEval.evaluatedAt,
  });
  await appendAuditReceipt(receipt);

  return {
    ok: true,
    receipt,
    data: await handleGetIssuePanelData(req),
  };
}

export async function handleClassifyIssue(req) {
  const { payload = {}, context = {} } = req;
  const issueKey = payload.issueKey || context?.extension?.issue?.key;
  const controlCode = String(payload.controlCode || 'UNCONTROLLED').trim().toUpperCase();
  const callerAccountId = context?.accountId || 'eco-user';

  if (!issueKey) {
    return { error: 'issueKey is required.' };
  }

  const eco = await isEcoAdmin(callerAccountId);
  if (!eco) {
    return { error: 'Only an Export Control Officer (ECO) can modify issue export classification.' };
  }

  const projectKey = issueKey.split('-')[0] || 'UNKNOWN';

  if (controlCode === 'CLEAR_DIRECT' || controlCode === 'UNCONTROLLED') {
    await deleteIssueClassification(issueKey);
  } else {
    const catalog = getControlCode(controlCode);
    const normalized = normalizeClassification({
      regime: payload.regime || catalog?.regime || 'EAR',
      controlCode,
      title: payload.title || catalog?.title || controlCode,
      tcpId: payload.tcpId || '',
      notes: payload.notes || '',
      classifiedBy: callerAccountId,
      classifiedAt: new Date().toISOString(),
    });
    await setIssueClassification(issueKey, normalized);
  }

  const resolved = await resolveIssueEffectiveControl(issueKey, {
    cloudId: context?.cloudId || null,
    allowTeamworkGraph: false,
    writeCache: true,
  });

  const demoBinding = await getDemoAssignee(issueKey);
  const activeAssigneeId = demoBinding?.memberId || resolved.issue?.fields?.assignee?.accountId || null;
  const assigneeProfile = activeAssigneeId ? await getProfileSecret(activeAssigneeId) : null;

  const rawEval = evaluateDeemedExport({
    issueKey,
    classification: resolved.effectiveClassification,
    inheritedFrom: resolved.inheritedFrom,
    inheritanceChain: resolved.inheritanceChain,
    assigneeAccountId: activeAssigneeId,
    assigneeProfile,
  });

  await setHoldLabel(issueKey, !rawEval.allowed, resolved.issue?.fields?.labels);

  const receipt = createAuditReceipt({
    projectKey,
    issueKey,
    action: 'ECO_CLASSIFY',
    actorAccountId: callerAccountId,
    assigneeRef: activeAssigneeId || 'unassigned',
    regime: rawEval.effectiveClassification.regime,
    controlCode: rawEval.effectiveClassification.controlCode,
    verdict: rawEval.verdict,
    statutoryPenaltyMaxUsd: rawEval.statutoryPenaltyMaxUsd,
    statuteCitations: rawEval.statuteCitations,
    timestamp: rawEval.evaluatedAt,
  });
  await appendAuditReceipt(receipt);

  return {
    ok: true,
    receipt,
    data: await handleGetIssuePanelData(req),
  };
}

export async function handleStampAuditReceipt(req) {
  const { payload = {}, context = {} } = req;
  const issueKey = payload.issueKey || context?.extension?.issue?.key;
  const callerAccountId = context?.accountId || 'eco-user';

  if (!issueKey) {
    return { error: 'issueKey is required.' };
  }

  const projectKey = issueKey.split('-')[0] || 'UNKNOWN';
  const [resolved, demoBinding] = await Promise.all([
    resolveIssueEffectiveControl(issueKey, {
      cloudId: context?.cloudId || null,
      allowTeamworkGraph: false,
      writeCache: true,
    }),
    getDemoAssignee(issueKey),
  ]);

  const activeAssigneeId = demoBinding?.memberId || resolved.issue?.fields?.assignee?.accountId || null;
  const assigneeProfile = activeAssigneeId ? await getProfileSecret(activeAssigneeId) : null;

  const rawEval = evaluateDeemedExport({
    issueKey,
    classification: resolved.effectiveClassification,
    inheritedFrom: resolved.inheritedFrom,
    inheritanceChain: resolved.inheritanceChain,
    assigneeAccountId: activeAssigneeId,
    assigneeProfile,
  });
  const redacted = redactEvaluationForRole(rawEval, 'ENGINEER');

  const receipt = createAuditReceipt({
    projectKey,
    issueKey,
    action: 'MANUAL_VERIFY',
    actorAccountId: callerAccountId,
    assigneeRef: activeAssigneeId || 'unassigned',
    regime: redacted.effectiveClassification.regime,
    controlCode: redacted.effectiveClassification.controlCode,
    verdict: redacted.verdict,
    statutoryPenaltyMaxUsd: redacted.statutoryPenaltyMaxUsd,
    statuteCitations: redacted.statuteCitations,
    timestamp: redacted.evaluatedAt,
  });

  await appendAuditReceipt(receipt);
  const commentRes = await postComplianceReceiptComment(issueKey, receipt, redacted.publicReason);

  return {
    ok: true,
    receipt,
    commentPosted: commentRes.ok,
  };
}
