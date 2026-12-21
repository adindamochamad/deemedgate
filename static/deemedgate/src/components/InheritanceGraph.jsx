import { router } from '@forge/bridge';
import { regimeBadgeClass } from '../utils/format.js';

function sourceLabel(sourceType) {
  switch (sourceType) {
    case 'PARENT_EPIC':
      return 'Parent Epic';
    case 'LINKED_ISSUE':
      return 'Linked Issue';
    case 'CONFLUENCE_SPEC':
      return 'Confluence TCP Spec';
    case 'TEAMWORK_GRAPH':
      return 'Teamwork Graph';
    case 'SELF':
      return 'Direct Ticket';
    default:
      return sourceType || 'Related Node';
  }
}

function graphSourceBadge(graphSource) {
  switch (graphSource) {
    case 'TEAMWORK_GRAPH':
      return 'Teamwork Graph';
    case 'TEAMWORK_GRAPH_HYBRID':
      return 'Teamwork Graph + Jira Hierarchy';
    case 'JIRA_HIERARCHY':
      return 'Jira Hierarchy & Links';
    default:
      return 'Direct Classification';
  }
}

export default function InheritanceGraph({
  issueKey,
  effectiveClassification,
  inheritedFrom,
  inheritanceChain = [],
  graphSource,
}) {
  const hasInheritance = Boolean(inheritedFrom);
  const nonSelfNodes = (inheritanceChain || []).filter((n) => n.sourceType !== 'SELF');

  const openTarget = (node) => {
    if (node.sourceUrl) {
      router.open(node.sourceUrl);
      return;
    }
    if (node.sourceKey && /^[A-Z][A-Z0-9]+-\d+$/.test(node.sourceKey)) {
      router.open(`/browse/${node.sourceKey}`);
    }
  };

  return (
    <div className="dg-card">
      <div className="dg-card-header">
        <h3 className="dg-card-title">
          Transitive Control Lineage
          {hasInheritance && <span className="dg-badge dg-badge-warning">Inherited Control</span>}
        </h3>
        <span className="dg-badge dg-badge-brand">{graphSourceBadge(graphSource)}</span>
      </div>

      {!hasInheritance && nonSelfNodes.length === 0 ? (
        <div style={{ fontSize: 12, color: '#44546f' }}>
          Classification <strong className="dg-mono">{effectiveClassification?.controlCode || 'UNCONTROLLED'}</strong>{' '}
          is directly governed by <strong className="dg-mono">{issueKey}</strong> (no stricter parent Epic, linked issue,
          or Confluence TCP spec detected).
        </div>
      ) : (
        <div>
          <div className="dg-chain">
            {nonSelfNodes.map((node, idx) => {
              const isWinner =
                inheritedFrom &&
                inheritedFrom.sourceKey === node.sourceKey &&
                inheritedFrom.sourceType === node.sourceType;
              return (
                <div key={`${node.sourceKey}-${idx}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  <div className={`dg-chain-node ${isWinner ? 'winner' : ''}`}>
                    <span style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', color: '#626f86' }}>
                      {sourceLabel(node.sourceType)}
                    </span>
                    <button
                      type="button"
                      className="dg-link-btn"
                      style={{ textAlign: 'left' }}
                      onClick={() => openTarget(node)}
                    >
                      {node.sourceKey}
                    </button>
                    <div style={{ marginTop: 2 }}>
                      <span className={`dg-badge ${regimeBadgeClass(node.classification?.regime)}`}>
                        {node.classification?.regime} · {node.classification?.controlCode}
                      </span>
                    </div>
                  </div>
                  <span className="dg-chain-arrow">→</span>
                </div>
              );
            })}

            <div className="dg-chain-node winner">
              <span style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', color: '#0c66e4' }}>
                Effective on {issueKey}
              </span>
              <strong className="dg-mono" style={{ fontSize: 12 }}>
                {effectiveClassification?.regime} · {effectiveClassification?.controlCode}
              </strong>
              <span style={{ fontSize: 11, color: '#44546f' }}>
                {hasInheritance
                  ? `Inherited from ${inheritedFrom.sourceKey}`
                  : 'Direct classification governs'}
              </span>
            </div>
          </div>

          <div style={{ marginTop: 8, fontSize: 11.5, color: '#626f86' }}>
            Strictness precedence: <span className="dg-mono">ITAR &gt; EAR Controlled &gt; EAR99 &gt; Excluded &gt; Uncontrolled</span> (never downgrades).
          </div>
        </div>
      )}
    </div>
  );
}
