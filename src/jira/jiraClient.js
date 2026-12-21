import { asApp, asUser, route } from '@forge/api';

export const HOLD_LABEL = 'deemed-export-hold';

const ISSUE_FIELDS = 'summary,status,assignee,parent,issuelinks,labels,project,issuetype,description';

async function safeJson(res) {
  try {
    return await res.json();
  } catch {
    return null;
  }
}

export async function getCurrentUser() {
  try {
    const res = await asUser().requestJira(route`/rest/api/3/myself`);
    if (!res.ok) return null;
    return await safeJson(res);
  } catch {
    return null;
  }
}

export async function getIssue(issueKey) {
  if (!issueKey) return null;
  const res = await asApp().requestJira(
    route`/rest/api/3/issue/${issueKey}?fields=${ISSUE_FIELDS}`,
  );
  if (!res.ok) {
    return null;
  }
  return await safeJson(res);
}

export async function getRemoteLinks(issueKey) {
  if (!issueKey) return [];
  try {
    const res = await asApp().requestJira(route`/rest/api/3/issue/${issueKey}/remotelink`);
    if (!res.ok) return [];
    const data = await safeJson(res);
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

/**
 * Searches project issues using Jira Cloud v3 /search/jql endpoint.
 */
export async function searchProjectIssues(projectKey, maxResults = 50) {
  if (!projectKey) return [];
  const jql = `project = "${String(projectKey).replace(/"/g, '')}" ORDER BY updated DESC`;
  const fieldsList = ISSUE_FIELDS.split(',');

  const res = await asApp().requestJira(route`/rest/api/3/search/jql`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      jql,
      maxResults,
      fields: fieldsList,
    }),
  });

  if (res.ok) {
    const data = await safeJson(res);
    return Array.isArray(data?.issues) ? data.issues : [];
  }

  return [];
}

export async function getProjectDetails(projectKey) {
  if (!projectKey) return null;
  try {
    const res = await asApp().requestJira(route`/rest/api/3/project/${projectKey}`);
    if (!res.ok) return null;
    return await safeJson(res);
  } catch {
    return null;
  }
}

export async function getAssignableUsers(projectKey) {
  if (!projectKey) return [];
  try {
    const res = await asApp().requestJira(
      route`/rest/api/3/user/assignable/search?project=${projectKey}&maxResults=50`,
    );
    if (!res.ok) return [];
    const data = await safeJson(res);
    return Array.isArray(data)
      ? data.filter((u) => u && u.accountType === 'atlassian' && u.active !== false)
      : [];
  } catch {
    return [];
  }
}

/**
 * Adds or removes the `deemed-export-hold` label idempotently.
 */
export async function setHoldLabel(issueKey, shouldHold, existingLabels = null) {
  if (!issueKey) return { changed: false };
  let labels = existingLabels;
  if (!Array.isArray(labels)) {
    const issue = await getIssue(issueKey);
    labels = issue?.fields?.labels || [];
  }

  const hasHold = labels.includes(HOLD_LABEL);
  if (shouldHold === hasHold) {
    return { changed: false, hasHold };
  }

  const updateOp = shouldHold ? [{ add: HOLD_LABEL }] : [{ remove: HOLD_LABEL }];
  const res = await asApp().requestJira(route`/rest/api/3/issue/${issueKey}`, {
    method: 'PUT',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      update: {
        labels: updateOp,
      },
    }),
  });

  return { changed: res.ok, hasHold: shouldHold, status: res.status };
}

export async function assignIssue(issueKey, accountId) {
  if (!issueKey) return { ok: false, status: 400 };
  const res = await asApp().requestJira(route`/rest/api/3/issue/${issueKey}/assignee`, {
    method: 'PUT',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      accountId: accountId || null,
    }),
  });
  return { ok: res.ok, status: res.status };
}

/**
 * Posts a privacy-redacted (8 U.S.C. §1324b) SHA-256 compliance audit receipt as an ADF comment.
 */
export async function postComplianceReceiptComment(issueKey, receipt, publicReason) {
  if (!issueKey || !receipt) return { ok: false };

  const penaltyText =
    receipt.statutoryPenaltyMaxUsd > 0
      ? `$${receipt.statutoryPenaltyMaxUsd.toLocaleString('en-US')} max civil penalty`
      : '$0 (Cleared)';

  const adfBody = {
    version: 1,
    type: 'doc',
    content: [
      {
        type: 'panel',
        attrs: {
          panelType: receipt.verdict === 'CLEAR' ? 'success' : receipt.verdict === 'CLEAR_WITH_WARNING' ? 'warning' : 'error',
        },
        content: [
          {
            type: 'paragraph',
            content: [
              {
                type: 'text',
                text: `DeemedGate Compliance Receipt — ${receipt.verdict}`,
                marks: [{ type: 'strong' }],
              },
            ],
          },
          {
            type: 'paragraph',
            content: [
              {
                type: 'text',
                text: `Classification: ${receipt.regime} (${receipt.controlCode}) | Statutory Exposure: ${penaltyText}`,
              },
            ],
          },
          {
            type: 'paragraph',
            content: [
              {
                type: 'text',
                text: publicReason || 'Deterministic EAR/ITAR verification recorded.',
              },
            ],
          },
          {
            type: 'paragraph',
            content: [
              {
                type: 'text',
                text: `Citations: ${(receipt.statuteCitations || []).join(', ') || 'N/A'} | Privacy: Redacted per 8 U.S.C. §1324b`,
              },
            ],
          },
          {
            type: 'paragraph',
            content: [
              {
                type: 'text',
                text: `Receipt ID: ${receipt.receiptId} | SHA-256: `,
              },
              {
                type: 'text',
                text: receipt.sha256,
                marks: [{ type: 'code' }],
              },
            ],
          },
        ],
      },
    ],
  };

  const res = await asApp().requestJira(route`/rest/api/3/issue/${issueKey}/comment`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ body: adfBody }),
  });

  return { ok: res.ok, status: res.status };
}

export async function createIssue({
  projectKey,
  issueTypeId,
  issueTypeName = 'Task',
  summary,
  descriptionText = '',
  parentKey = null,
  labels = [],
}) {
  const fields = {
    project: { key: projectKey },
    summary,
    issuetype: issueTypeId ? { id: issueTypeId } : { name: issueTypeName },
  };

  if (descriptionText) {
    fields.description = {
      version: 1,
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [{ type: 'text', text: descriptionText }],
        },
      ],
    };
  }

  if (parentKey) {
    fields.parent = { key: parentKey };
  }

  if (Array.isArray(labels) && labels.length > 0) {
    fields.labels = labels;
  }

  const res = await asApp().requestJira(route`/rest/api/3/issue`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ fields }),
  });

  const data = await safeJson(res);
  if (!res.ok) {
    const errMsg = data?.errorMessages?.join('; ') || JSON.stringify(data?.errors || data || res.status);
    throw new Error(`Failed to create Jira issue "${summary}": ${errMsg}`);
  }
  return data;
}

export async function createIssueLink({ inwardIssueKey, outwardIssueKey, linkTypeName = 'Relates' }) {
  try {
    const res = await asApp().requestJira(route`/rest/api/3/issueLink`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        type: { name: linkTypeName },
        inwardIssue: { key: inwardIssueKey },
        outwardIssue: { key: outwardIssueKey },
      }),
    });
    return { ok: res.ok, status: res.status };
  } catch {
    return { ok: false };
  }
}

export async function deleteIssue(issueKey) {
  try {
    const res = await asApp().requestJira(route`/rest/api/3/issue/${issueKey}?deleteSubtasks=true`, {
      method: 'DELETE',
    });
    return { ok: res.ok, status: res.status };
  } catch {
    return { ok: false };
  }
}
