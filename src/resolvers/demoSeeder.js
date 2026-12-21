import { createAuditReceipt } from '../core/audit.js';
import { evaluateDeemedExport } from '../core/engine.js';
import { resolveIssueEffectiveControl } from '../jira/graphResolver.js';
import {
  HOLD_LABEL,
  createIssue,
  createIssueLink,
  deleteIssue,
  getProjectDetails,
  searchProjectIssues,
  setHoldLabel,
} from '../jira/jiraClient.js';
import {
  appendAuditReceipt,
  deleteDemoState,
  deleteIssueClassification,
  getDemoState,
  saveProfileSecretsBatch,
  setDemoAssignee,
  setDemoState,
  setIssueClassification,
} from '../storage/store.js';

function isoDateOffsetDays(days) {
  const d = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  return d.toISOString().slice(0, 10);
}

/**
 * Builds the 5 canonical aerospace & semiconductor ECO roster profiles.
 * Expiry dates are computed relative to today so demos always showcase the 12-day
 * warning window and expired license state cleanly.
 */
export function buildDemoRosterProfiles() {
  const nowIso = new Date().toISOString();
  return [
    {
      memberId: 'demo-wei-chen',
      displayName: 'Dr. Wei Chen',
      emailHint: 'w.chen@aero-semicon.example',
      department: 'Lithography & Propulsion Systems',
      isSynthetic: true,
      usPersonStatus: 'FOREIGN_PERSON',
      mostRecentCountry: 'CA',
      allCountries: ['CA', 'CN'],
      authorizations: [],
      verifiedByEco: true,
      verifiedAt: nowIso,
    },
    {
      memberId: 'demo-marcus-vance',
      displayName: 'Marcus Vance',
      emailHint: 'm.vance@aero-semicon.example',
      department: 'Propulsion Engineering',
      isSynthetic: true,
      usPersonStatus: 'US_CITIZEN',
      mostRecentCountry: 'US',
      allCountries: ['US'],
      authorizations: [],
      verifiedByEco: true,
      verifiedAt: nowIso,
    },
    {
      memberId: 'demo-priya-nair',
      displayName: 'Priya Nair',
      emailHint: 'p.nair@aero-semicon.example',
      department: 'Semiconductor Process',
      isSynthetic: true,
      usPersonStatus: 'FOREIGN_PERSON',
      mostRecentCountry: 'IN',
      allCountries: ['IN'],
      authorizations: [
        {
          id: 'BIS-D1049281',
          authority: 'BIS',
          type: 'BIS_LICENSE',
          coveredCodes: ['3E001', '3E002'],
          validFrom: isoDateOffsetDays(-353),
          expiresAt: isoDateOffsetDays(12),
          notes: 'BIS Deemed Export License for 3nm EUV lithography process technology',
        },
      ],
      verifiedByEco: true,
      verifiedAt: nowIso,
    },
    {
      memberId: 'demo-elena-rostova',
      displayName: 'Elena Rostova',
      emailHint: 'e.rostova@aero-semicon.example',
      department: 'Cryogenic Research',
      isSynthetic: true,
      usPersonStatus: 'FOREIGN_PERSON',
      mostRecentCountry: 'RU',
      allCountries: ['RU'],
      authorizations: [
        {
          id: 'BIS-D0991102',
          authority: 'BIS',
          type: 'BIS_LICENSE',
          coveredCodes: ['3E001'],
          validFrom: isoDateOffsetDays(-730),
          expiresAt: isoDateOffsetDays(-180),
          notes: 'Prior BIS license — EXPIRED',
        },
      ],
      verifiedByEco: true,
      verifiedAt: nowIso,
    },
    {
      memberId: 'demo-unverified-contractor',
      displayName: 'Alex Mercer (Contractor)',
      emailHint: 'a.mercer@external-vendor.example',
      department: 'External Telemetry Vendor',
      isSynthetic: true,
      usPersonStatus: 'FOREIGN_PERSON',
      mostRecentCountry: 'DE',
      allCountries: ['DE'],
      authorizations: [],
      verifiedByEco: false,
      verifiedAt: '',
    },
  ];
}

async function resolveProjectIssueTypes(projectKey) {
  const details = await getProjectDetails(projectKey);
  const types = Array.isArray(details?.issueTypes)
    ? details.issueTypes.filter((t) => !t.subtask)
    : [];

  const epic = types.find((t) => String(t.name || '').toLowerCase() === 'epic') || null;
  const task =
    types.find((t) => String(t.name || '').toLowerCase() === 'task') ||
    types.find((t) => String(t.name || '').toLowerCase() === 'story') ||
    types.find((t) => t.id !== epic?.id) ||
    types[0] ||
    null;

  return {
    epicTypeId: epic?.id || task?.id || null,
    epicTypeName: epic?.name || task?.name || 'Epic',
    hasDedicatedEpic: Boolean(epic),
    taskTypeId: task?.id || null,
    taskTypeName: task?.name || 'Task',
  };
}

/**
 * 1-Click "Load Demo Program":
 * Seeds a complete 5-ticket Aerospace & Semiconductor Deemed Export scenario +
 * encrypted ECO roster + parent/link inheritance + initial SHA-256 audit receipts in <5s.
 */
export async function seedDemoProgram(projectKey, actorAccountId = 'eco-seeder') {
  const normalizedProject = String(projectKey || '').trim().toUpperCase();
  if (!normalizedProject) {
    throw new Error('projectKey is required to load the demo program.');
  }

  const nowIso = new Date().toISOString();

  // 0. Remove any prior or orphaned demo issues so seeding is 100% idempotent
  await resetDemoProgram(normalizedProject);

  // 1. Seed encrypted ECO roster in a single index-safe batch
  const profiles = buildDemoRosterProfiles();
  const profileMap = new Map(profiles.map((p) => [p.memberId, p]));
  await saveProfileSecretsBatch(profiles);

  // 2. Discover valid Jira issue types for this project
  const issueTypes = await resolveProjectIssueTypes(normalizedProject);

  // 3. Create parent Epic (#1: EAR ECCN 3E001, assigned to Dr. Wei Chen -> CLEAR NLR)
  const epicIssue = await createIssue({
    projectKey: normalizedProject,
    issueTypeId: issueTypes.epicTypeId,
    issueTypeName: issueTypes.epicTypeName,
    summary: '[ECCN 3E001] 3nm EUV Lithography Stage Controller',
    descriptionText:
      'Controlled semiconductor lithography development technology under ECCN 3E001 (NS1, AT1). ' +
      'Assigned to Dr. Wei Chen (most recent citizenship: Canada, born PRC). Under EAR 15 CFR §734.13(b), ' +
      'only the most recent nationality is evaluated -> CLEAR (No License Required).',
    labels: ['deemedgate-demo', 'ear-3e001'],
  });

  // 4. Create remaining 4 tickets in parallel (<2s total)
  const childCreatePromise = createIssue({
    projectKey: normalizedProject,
    issueTypeId: issueTypes.taskTypeId,
    issueTypeName: issueTypes.taskTypeName,
    summary: 'Fix thermal sensor telemetry ring buffer overflow',
    descriptionText:
      'Routine firmware bug fix — ticket itself is UNMARKED, but inherits ECCN 3E001 control ' +
      'transitively from parent Epic. Assigned to unverified external contractor -> BLOCKED (fail-closed) ' +
      'with automatic deemed-export-hold label.',
    parentKey: issueTypes.hasDedicatedEpic ? epicIssue.key : null,
    labels: ['deemedgate-demo', HOLD_LABEL],
  }).catch(() =>
    // Fallback if project workflow disallows parent field on this issue type
    createIssue({
      projectKey: normalizedProject,
      issueTypeId: issueTypes.taskTypeId,
      issueTypeName: issueTypes.taskTypeName,
      summary: 'Fix thermal sensor telemetry ring buffer overflow',
      descriptionText:
        'Routine firmware bug fix — ticket itself is UNMARKED, but inherits ECCN 3E001 control ' +
        'transitively from linked parent Epic. Assigned to unverified external contractor -> BLOCKED (fail-closed).',
      labels: ['deemedgate-demo', HOLD_LABEL],
    }),
  );

  const [itarIssue, childIssue, expiringLicenseIssue, fundamentalResearchIssue] = await Promise.all([
    createIssue({
      projectKey: normalizedProject,
      issueTypeId: issueTypes.taskTypeId,
      issueTypeName: issueTypes.taskTypeName,
      summary: '[ITAR USML-IV] Liquid Rocket Engine Cryogenic Injector Spec',
      descriptionText:
        'Defense launch vehicle propulsion technical data controlled under 22 CFR §121.1 Category IV(i). ' +
        'Assigned to Dr. Wei Chen (CA citizen, born PRC). Under ITAR 22 CFR §120.50(b), ALL current and historical ' +
        'nationalities are evaluated -> PROHIBITED (§126.1 Policy of Denial, $1,271,078 max penalty). ' +
        'Try transitioning this ticket to In Progress to witness the hard workflow validator block!',
      labels: ['deemedgate-demo', 'itar-usml-iv', HOLD_LABEL],
    }),
    childCreatePromise,
    createIssue({
      projectKey: normalizedProject,
      issueTypeId: issueTypes.taskTypeId,
      issueTypeName: issueTypes.taskTypeName,
      summary: '[ECCN 3E001] Calibrate wafer alignment interferometer feedback loop',
      descriptionText:
        'Controlled under ECCN 3E001. Assigned to Priya Nair (Active BIS License BIS-D1049281 expiring in 12 days) -> ' +
        'CLEAR WITH WARNING (renewal required within 30 days).',
      parentKey: issueTypes.hasDedicatedEpic ? epicIssue.key : null,
      labels: ['deemedgate-demo', 'ear-3e001'],
    }).catch(() =>
      createIssue({
        projectKey: normalizedProject,
        issueTypeId: issueTypes.taskTypeId,
        issueTypeName: issueTypes.taskTypeName,
        summary: '[ECCN 3E001] Calibrate wafer alignment interferometer feedback loop',
        descriptionText:
          'Controlled under ECCN 3E001. Assigned to Priya Nair (Active BIS License BIS-D1049281 expiring in 12 days).',
        labels: ['deemedgate-demo', 'ear-3e001'],
      }),
    ),
    createIssue({
      projectKey: normalizedProject,
      issueTypeId: issueTypes.taskTypeId,
      issueTypeName: issueTypes.taskTypeName,
      summary: '[§734.8 Fundamental Research] Open-source cryogenic heat transfer benchmark',
      descriptionText:
        'Public university research intended for open publication. Excluded from EAR deemed export controls ' +
        'under 15 CFR §734.8 -> CLEAR for all personnel.',
      labels: ['deemedgate-demo', 'fundamental-research'],
    }),
  ]);

  // Ensure explicit Jira link between Epic and Child even if project lacked Epic hierarchy
  await createIssueLink({
    inwardIssueKey: childIssue.key,
    outwardIssueKey: epicIssue.key,
    linkTypeName: 'Relates',
  });

  // 5. Persist classifications & synthetic demo assignee bindings in parallel
  // NOTE: childIssue intentionally has NO direct classification so it proves live transitive inheritance!
  await Promise.all([
    setIssueClassification(epicIssue.key, {
      regime: 'EAR',
      controlCode: '3E001',
      title: 'Semiconductor Process & Lithography Technology (<=3nm)',
      tcpId: 'TCP-2026-EUV-01',
      reasonForControl: ['NS1', 'AT1'],
      classifiedBy: actorAccountId,
      classifiedAt: nowIso,
      notes: '3nm EUV stage controller technical data',
    }),
    setIssueClassification(itarIssue.key, {
      regime: 'ITAR',
      controlCode: 'USML-IV',
      title: 'Launch Vehicles, Rockets & Propulsion Tech Data (Cat IV(i))',
      tcpId: 'TCP-2026-PROP-04',
      reasonForControl: ['ITAR_USML'],
      classifiedBy: actorAccountId,
      classifiedAt: nowIso,
      notes: 'Liquid cryogenic rocket injector geometry & flow parameters',
    }),
    setIssueClassification(expiringLicenseIssue.key, {
      regime: 'EAR',
      controlCode: '3E001',
      title: 'Semiconductor Process & Lithography Technology (<=3nm)',
      tcpId: 'TCP-2026-EUV-01',
      reasonForControl: ['NS1', 'AT1'],
      classifiedBy: actorAccountId,
      classifiedAt: nowIso,
      notes: 'Wafer interferometer calibration parameters',
    }),
    setIssueClassification(fundamentalResearchIssue.key, {
      regime: 'EXCLUDED',
      controlCode: '734.8',
      title: 'Fundamental Research (Accredited Institution — Excluded from EAR)',
      reasonForControl: [],
      classifiedBy: actorAccountId,
      classifiedAt: nowIso,
      notes: 'Open MIT/industry cryogenic benchmark publication',
    }),
    setDemoAssignee(epicIssue.key, 'demo-wei-chen'),
    setDemoAssignee(itarIssue.key, 'demo-wei-chen'),
    setDemoAssignee(childIssue.key, 'demo-unverified-contractor'),
    setDemoAssignee(expiringLicenseIssue.key, 'demo-priya-nair'),
    setDemoAssignee(fundamentalResearchIssue.key, 'demo-elena-rostova'),
  ]);

  // 6. Warm effective caches & seed initial SHA-256 audit receipts
  const seededKeys = [
    { key: epicIssue.key, role: 'EAR_CLEAR', assigneeId: 'demo-wei-chen' },
    { key: itarIssue.key, role: 'ITAR_PROHIBITED', assigneeId: 'demo-wei-chen' },
    { key: childIssue.key, role: 'INHERITED_UNVERIFIED', assigneeId: 'demo-unverified-contractor' },
    { key: expiringLicenseIssue.key, role: 'EXPIRING_WARNING', assigneeId: 'demo-priya-nair' },
    { key: fundamentalResearchIssue.key, role: 'FUNDAMENTAL_RESEARCH', assigneeId: 'demo-elena-rostova' },
  ];

  await Promise.all(
    seededKeys.map(async (item) => {
      const resolved = await resolveIssueEffectiveControl(item.key, {
        allowTeamworkGraph: false,
        writeCache: true,
      });
      const evalResult = evaluateDeemedExport({
        issueKey: item.key,
        classification: resolved.effectiveClassification,
        inheritedFrom: resolved.inheritedFrom,
        inheritanceChain: resolved.inheritanceChain,
        assigneeAccountId: item.assigneeId,
        assigneeProfile: profileMap.get(item.assigneeId) || null,
      });
      await setHoldLabel(item.key, !evalResult.allowed);
      const receipt = createAuditReceipt({
        projectKey: normalizedProject,
        issueKey: item.key,
        action: 'ECO_CLASSIFY',
        actorAccountId,
        assigneeRef: item.assigneeId,
        regime: evalResult.effectiveClassification.regime,
        controlCode: evalResult.effectiveClassification.controlCode,
        verdict: evalResult.verdict,
        statutoryPenaltyMaxUsd: evalResult.statutoryPenaltyMaxUsd,
        statuteCitations: evalResult.statuteCitations,
        timestamp: evalResult.evaluatedAt,
      });
      await appendAuditReceipt(receipt);
    }),
  );

  const demoState = {
    projectKey: normalizedProject,
    seededAt: nowIso,
    seededBy: actorAccountId,
    issues: {
      earEpicKey: epicIssue.key,
      itarProhibitedKey: itarIssue.key,
      inheritedChildKey: childIssue.key,
      expiringLicenseKey: expiringLicenseIssue.key,
      fundamentalResearchKey: fundamentalResearchIssue.key,
    },
    issueKeys: seededKeys.map((s) => s.key),
    rosterMemberIds: profiles.map((p) => p.memberId),
  };

  await setDemoState(normalizedProject, demoState);
  return demoState;
}

/**
 * Cleanly removes previously seeded demo issues and KVS classifications for repeatable demos.
 */
export async function resetDemoProgram(projectKey) {
  const normalizedProject = String(projectKey || '').trim().toUpperCase();
  const [state, projectIssues] = await Promise.all([
    getDemoState(normalizedProject),
    searchProjectIssues(normalizedProject, 50),
  ]);

  const trackedKeys = Array.isArray(state?.issueKeys) ? state.issueKeys : [];
  const labeledKeys = (projectIssues || [])
    .filter((issue) => Array.isArray(issue?.fields?.labels) && issue.fields.labels.includes('deemedgate-demo'))
    .map((issue) => issue.key);

  const issueKeys = [...new Set([...trackedKeys, ...labeledKeys])];
  if (issueKeys.length === 0 && !state) {
    return { reset: false, deletedCount: 0 };
  }

  await Promise.all(
    issueKeys.map(async (key) => {
      await Promise.all([
        deleteIssueClassification(key),
        setDemoAssignee(key, null),
        deleteIssue(key),
      ]);
    }),
  );

  await deleteDemoState(normalizedProject);
  return { reset: true, deletedCount: issueKeys.length };
}
