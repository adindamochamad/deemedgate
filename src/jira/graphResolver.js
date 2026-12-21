import { asUser } from '@forge/api';
import { resolveEffectiveClassification } from '../core/engine.js';
import {
  getIssueClassification,
  getPageClassification,
  setEffectiveCache,
} from '../storage/store.js';
import { getIssue, getRemoteLinks } from './jiraClient.js';

/**
 * Extracts a Confluence page ID from an Atlassian Confluence URL or ARI if present.
 */
export function extractConfluencePageId(urlOrAri) {
  if (!urlOrAri || typeof urlOrAri !== 'string') return null;
  const pageMatch = urlOrAri.match(/\/pages\/(\d+)/);
  if (pageMatch) return pageMatch[1];
  const ariMatch = urlOrAri.match(/confluence:page:[^/]+\/(\d+)/i);
  if (ariMatch) return ariMatch[1];
  return null;
}

/**
 * Attempts to query Atlassian Teamwork Graph (asUser) for connected Confluence pages
 * and related Jira work items. Gracefully returns empty metadata if called outside
 * user context (e.g., background trigger/validator) or if graph indexing is pending.
 */
async function queryTeamworkGraphEdges(issue, cloudId) {
  const result = {
    usedTeamworkGraph: false,
    confluencePageIds: [],
    linkedIssueKeys: [],
  };

  if (!issue?.id || !cloudId) return result;

  try {
    const issueAri = `ari:cloud:jira:${cloudId}:issue/${issue.id}`;
    const cypherQuery = `
      query DeemedGateIssueGraph($id: ID!) {
        graphStore {
          cypherQuery(
            query: "MATCH (i {id: $id})-[r]-(n) RETURN n.id AS targetId LIMIT 25",
            params: { id: $id }
          ) {
            edges {
              node {
                columns {
                  key
                  value {
                    ... on GraphStoreCypherQueryRowItemNode {
                      id
                    }
                  }
                }
              }
            }
          }
        }
      }
    `;

    const res = await asUser().requestTeamworkGraph(cypherQuery, { id: issueAri });
    if (!res.ok) return result;

    const payload = await res.json();
    const edges = payload?.data?.graphStore?.cypherQuery?.edges || [];
    result.usedTeamworkGraph = true;

    for (const edge of edges) {
      const cols = edge?.node?.columns || [];
      for (const col of cols) {
        const targetId = col?.value?.id;
        if (!targetId || typeof targetId !== 'string') continue;
        const pageId = extractConfluencePageId(targetId);
        if (pageId) {
          result.confluencePageIds.push(pageId);
        }
      }
    }
  } catch {
    // Graceful fallback to Jira REST hierarchy & links when asUser / TWG is unavailable
  }

  return result;
}

/**
 * Hybrid Graph & Hierarchy Resolver:
 * Walks parent Epic, Jira issue links, Jira remote links (Confluence specs),
 * and Teamwork Graph edges, then resolves the strictest effective classification
 * (ITAR > EAR > EAR99 > EXCLUDED > UNCONTROLLED) and caches it in Forge KVS for
 * sub-250ms jira:workflowValidator execution.
 */
export async function resolveIssueEffectiveControl(issueOrKey, options = {}) {
  const { cloudId = null, allowTeamworkGraph = true, writeCache = true } = options;

  const issue = typeof issueOrKey === 'string' ? await getIssue(issueOrKey) : issueOrKey;
  const issueKey = typeof issueOrKey === 'string' ? issueOrKey : issue?.key;

  if (!issueKey) {
    return {
      issue: null,
      directClassification: null,
      effectiveClassification: resolveEffectiveClassification(null, []).effectiveClassification,
      inheritedFrom: null,
      inheritanceChain: [],
      graphSource: 'DIRECT',
    };
  }

  const directClassification = await getIssueClassification(issueKey);
  const inheritedNodes = [];
  const seenKeys = new Set([issueKey]);
  let usedTeamworkGraph = false;

  if (issue?.fields) {
    // 1. Parent Epic / Ancestor traversal (up to 2 hops)
    const parentKey = issue.fields.parent?.key;
    if (parentKey && !seenKeys.has(parentKey)) {
      seenKeys.add(parentKey);
      const parentClass = await getIssueClassification(parentKey);
      if (parentClass) {
        inheritedNodes.push({
          sourceType: 'PARENT_EPIC',
          sourceKey: parentKey,
          classification: parentClass,
        });
      }
    }

    // 2. Jira Issue Links (inward + outward)
    const issueLinks = Array.isArray(issue.fields.issuelinks) ? issue.fields.issuelinks : [];
    const linkedKeys = [];
    for (const link of issueLinks) {
      const target = link.outwardIssue || link.inwardIssue;
      if (target?.key && !seenKeys.has(target.key)) {
        seenKeys.add(target.key);
        linkedKeys.push(target.key);
      }
    }

    if (linkedKeys.length > 0) {
      const linkedClasses = await Promise.all(linkedKeys.map((k) => getIssueClassification(k)));
      for (let i = 0; i < linkedKeys.length; i += 1) {
        if (linkedClasses[i]) {
          inheritedNodes.push({
            sourceType: 'LINKED_ISSUE',
            sourceKey: linkedKeys[i],
            classification: linkedClasses[i],
          });
        }
      }
    }

    // 3. Confluence TCP Specs via Jira Remote Links + Teamwork Graph
    const [remoteLinks, twgResult] = await Promise.all([
      getRemoteLinks(issueKey),
      allowTeamworkGraph ? queryTeamworkGraphEdges(issue, cloudId) : Promise.resolve({ usedTeamworkGraph: false, confluencePageIds: [] }),
    ]);

    usedTeamworkGraph = twgResult.usedTeamworkGraph;

    const confluenceCandidates = new Map();
    for (const rl of remoteLinks) {
      const url = rl?.object?.url || '';
      const title = rl?.object?.title || 'Confluence TCP Spec';
      const pageId = extractConfluencePageId(url);
      if (pageId) {
        confluenceCandidates.set(pageId, { title, url, sourceType: 'CONFLUENCE_SPEC' });
      }
    }

    for (const pageId of twgResult.confluencePageIds || []) {
      if (!confluenceCandidates.has(pageId)) {
        confluenceCandidates.set(pageId, {
          title: `Confluence Page ${pageId}`,
          url: '',
          sourceType: 'TEAMWORK_GRAPH',
        });
      }
    }

    if (confluenceCandidates.size > 0) {
      const entries = [...confluenceCandidates.entries()];
      const pageClasses = await Promise.all(entries.map(([pageId]) => getPageClassification(pageId)));
      for (let i = 0; i < entries.length; i += 1) {
        if (pageClasses[i]) {
          const [pageId, meta] = entries[i];
          inheritedNodes.push({
            sourceType: meta.sourceType,
            sourceKey: meta.title || `TCP-${pageId}`,
            sourceUrl: meta.url || undefined,
            classification: pageClasses[i],
          });
        }
      }
    }
  }

  const resolved = resolveEffectiveClassification(directClassification, inheritedNodes, issueKey);

  const graphSource = resolved.inheritedFrom
    ? resolved.inheritedFrom.sourceType === 'TEAMWORK_GRAPH'
      ? 'TEAMWORK_GRAPH'
      : usedTeamworkGraph
        ? 'TEAMWORK_GRAPH_HYBRID'
        : 'JIRA_HIERARCHY'
    : 'DIRECT';

  if (writeCache) {
    await setEffectiveCache(issueKey, {
      directClassification,
      effectiveClassification: resolved.effectiveClassification,
      inheritedFrom: resolved.inheritedFrom,
      inheritanceChain: resolved.inheritanceChain,
      graphSource,
    });
  }

  return {
    issue,
    directClassification,
    effectiveClassification: resolved.effectiveClassification,
    inheritedFrom: resolved.inheritedFrom,
    inheritanceChain: resolved.inheritanceChain,
    graphSource,
  };
}
