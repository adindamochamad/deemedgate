import { router } from '@forge/bridge';
import { useState } from 'react';
import {
  formatShortTimestamp,
  formatUsd,
  regimeBadgeClass,
  verdictMeta,
} from '../utils/format.js';

function actionBadge(action) {
  switch (action) {
    case 'TRANSITION_BLOCKED':
      return { label: 'Transition Blocked', cls: 'dg-badge-prohibited' };
    case 'TRANSITION_ALLOWED':
      return { label: 'Transition Allowed', cls: 'dg-badge-clear' };
    case 'ECO_CLASSIFY':
      return { label: 'ECO Classified', cls: 'dg-badge-brand' };
    case 'AUTO_ASSIGN_CHECK':
      return { label: 'Auto-Guard Trigger', cls: 'dg-badge-warning' };
    case 'MANUAL_VERIFY':
    default:
      return { label: 'Manual Receipt', cls: 'dg-badge-neutral' };
  }
}

export default function AuditLogTable({ receipts = [] }) {
  const [copiedId, setCopiedId] = useState('');

  const copyHash = async (receipt) => {
    try {
      await navigator.clipboard.writeText(receipt.sha256);
      setCopiedId(receipt.receiptId);
      setTimeout(() => setCopiedId(''), 1800);
    } catch {
      // Clipboard may be restricted in some iframes
    }
  };

  if (!receipts || receipts.length === 0) {
    return (
      <div className="dg-empty">
        <strong>No SHA-256 audit receipts recorded yet.</strong>
        <p style={{ margin: '6px 0 0', fontSize: 12.5 }}>
          Load the Demo Program, stamp a compliance receipt on an issue, or test a workflow transition to generate tamper-evident records.
        </p>
      </div>
    );
  }

  return (
    <div>
      <div style={{ marginBottom: 10, fontSize: 12, color: '#44546f' }}>
        Every gate decision is cryptographically hashed (canonical JSON + SHA-256) inside Atlassian Forge App Storage with{' '}
        <strong>zero citizenship PII stored</strong> (8 U.S.C. §1324b compliant).
      </div>

      <div className="dg-table-wrap">
        <table className="dg-table">
          <thead>
            <tr>
              <th>Timestamp</th>
              <th>Issue</th>
              <th>Action</th>
              <th>Control</th>
              <th>Verdict</th>
              <th>Exposure</th>
              <th>SHA-256 Receipt Digest</th>
            </tr>
          </thead>
          <tbody>
            {receipts.map((r) => {
              const vMeta = verdictMeta(r.verdict);
              const aMeta = actionBadge(r.action);
              return (
                <tr key={r.receiptId}>
                  <td className="dg-mono" style={{ fontSize: 11.5, whiteSpace: 'nowrap' }}>
                    {formatShortTimestamp(r.timestamp)}
                  </td>
                  <td>
                    <button
                      type="button"
                      className="dg-link-btn"
                      onClick={() => router.open(`/browse/${r.issueKey}`)}
                    >
                      {r.issueKey}
                    </button>
                  </td>
                  <td>
                    <span className={`dg-badge ${aMeta.cls}`}>{aMeta.label}</span>
                  </td>
                  <td>
                    <span className={`dg-badge ${regimeBadgeClass(r.regime)}`}>
                      {r.regime} · {r.controlCode}
                    </span>
                  </td>
                  <td>
                    <span className={`dg-badge ${vMeta.badgeClass}`}>{vMeta.label}</span>
                  </td>
                  <td className="dg-mono" style={{ fontWeight: 700, color: r.statutoryPenaltyMaxUsd > 0 ? '#ae2e24' : '#1f845a' }}>
                    {formatUsd(r.statutoryPenaltyMaxUsd)}
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <code className="dg-mono" style={{ fontSize: 11, color: '#44546f' }}>
                        {r.sha256 ? `${r.sha256.slice(0, 14)}…${r.sha256.slice(-6)}` : '—'}
                      </code>
                      <button
                        type="button"
                        className="dg-btn dg-btn-sm"
                        onClick={() => copyHash(r)}
                      >
                        {copiedId === r.receiptId ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
