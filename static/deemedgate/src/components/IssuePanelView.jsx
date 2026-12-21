import { invoke, router } from '@forge/bridge';
import { useCallback, useEffect, useState } from 'react';
import {
  formatRuleName,
  formatUsd,
  regimeBadgeClass,
  verdictMeta,
} from '../utils/format.js';
import { readDemoParams } from '../utils/demoParams.js';
import InheritanceGraph from './InheritanceGraph.jsx';
import WhatIfSimulator from './WhatIfSimulator.jsx';

export default function IssuePanelView({ context }) {
  const issueKey = context?.extension?.issue?.key || '';
  const projectKey = context?.extension?.project?.key || (issueKey ? issueKey.split('-')[0] : '');

  const [viewMode, setViewMode] = useState(() => readDemoParams().view || 'ECO');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState(false);
  const [selectedCode, setSelectedCode] = useState('');
  const [notice, setNotice] = useState(null);
  const [error, setError] = useState('');

  const fetchPanelData = useCallback(
    async (modeOverride) => {
      const activeMode = modeOverride || viewMode;
      setLoading(true);
      setError('');
      try {
        const res = await invoke('getIssuePanelData', {
          issueKey,
          projectKey,
          viewMode: activeMode,
        });
        if (res?.error) {
          setError(res.error);
        } else {
          setData(res);
          setSelectedCode(res.directClassification?.controlCode || 'UNCONTROLLED');
        }
      } catch (err) {
        setError(err?.message || 'Failed to evaluate issue clearance.');
      } finally {
        setLoading(false);
      }
    },
    [issueKey, projectKey, viewMode],
  );

  useEffect(() => {
    if (issueKey) {
      fetchPanelData(viewMode);
    }
  }, [issueKey, viewMode, fetchPanelData]);

  const handleToggleView = (nextMode) => {
    setViewMode(nextMode);
  };

  const handleReassign = async (memberId, displayName) => {
    setBusyAction(true);
    setNotice(null);
    setError('');
    try {
      const res = await invoke('reassignToCleared', {
        issueKey,
        projectKey,
        memberId,
        viewMode,
      });
      if (res?.error) {
        setError(res.error);
      } else {
        if (res.data) setData(res.data);
        setNotice({
          type: 'success',
          text: `Reassigned ${issueKey} to ${displayName}. Hold label synced & SHA-256 receipt recorded (${res.receipt?.sha256?.slice(0, 12)}…).`,
        });
      }
    } catch (err) {
      setError(err?.message || 'Reassignment failed.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleClassify = async () => {
    setBusyAction(true);
    setNotice(null);
    setError('');
    try {
      const res = await invoke('classifyIssue', {
        issueKey,
        projectKey,
        controlCode: selectedCode,
        viewMode,
      });
      if (res?.error) {
        setError(res.error);
      } else {
        if (res.data) setData(res.data);
        setNotice({
          type: 'success',
          text: `Updated classification on ${issueKey} to ${selectedCode}. Effective control & hold label synced.`,
        });
      }
    } catch (err) {
      setError(err?.message || 'Classification update failed.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleStampReceipt = async () => {
    setBusyAction(true);
    setNotice(null);
    setError('');
    try {
      const res = await invoke('stampAuditReceipt', { issueKey, projectKey });
      if (res?.error) {
        setError(res.error);
      } else {
        setNotice({
          type: 'success',
          text: `Tamper-evident SHA-256 receipt stamped (${res.receipt?.sha256?.slice(0, 16)}…) ${
            res.commentPosted ? '& posted as redacted Jira comment.' : 'to Forge KVS Audit Trail.'
          }`,
        });
      }
    } catch (err) {
      setError(err?.message || 'Failed to stamp audit receipt.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleLoadDemoFromPanel = async () => {
    setBusyAction(true);
    setNotice(null);
    setError('');
    try {
      const res = await invoke('loadDemoProgram', { projectKey });
      if (res?.error) {
        setError(res.error);
      } else {
        const itarKey = res.demoState?.issues?.itarProhibitedKey;
        setNotice({
          type: 'success',
          text: `Demo Aerospace & Semiconductor Program loaded (${res.demoState?.issueKeys?.join(', ')}). Open ${itarKey} or Export Control Tower to test the ITAR hard-block!`,
          jumpKey: itarKey,
        });
        await fetchPanelData(viewMode);
      }
    } catch (err) {
      setError(err?.message || 'Failed to load demo program.');
    } finally {
      setBusyAction(false);
    }
  };

  if (loading && !data) {
    return (
      <div className="dg-container-panel">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: 12, color: '#626f86' }}>
          <span className="dg-spinner" />
          <span>Evaluating EAR (15 CFR §734.13) &amp; ITAR (22 CFR §120.50) clearance for {issueKey}...</span>
        </div>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="dg-container-panel">
        <div className="dg-banner dg-banner-error">{error}</div>
      </div>
    );
  }

  const evaluation = data?.evaluation;
  const eff = data?.effectiveClassification;
  const vMeta = verdictMeta(evaluation?.verdict);
  const isRedacted = evaluation?.privacyRedacted === true;

  return (
    <div className="dg-container-panel">
      {/* Top Bar */}
      <div className="dg-topbar">
        <div className="dg-brand-row">
          <img src="./deemedgate-icon.svg" alt="DeemedGate" className="dg-brand-mark" />
          <div>
            <h2 className="dg-title">DeemedGate Export Control</h2>
            <div className="dg-subtitle">
              Deterministic EAR &amp; ITAR Gate · Runs on Atlassian (Zero External Egress)
            </div>
          </div>
        </div>

        <div className="dg-actions-row">
          {data?.isEco && (
            <div className="dg-segmented" title="Preview 8 U.S.C. §1324b privacy separation">
              <button
                type="button"
                className={viewMode === 'ECO' ? 'active' : ''}
                onClick={() => handleToggleView('ECO')}
              >
                ECO Admin View
              </button>
              <button
                type="button"
                className={viewMode === 'ENGINEER' ? 'active' : ''}
                onClick={() => handleToggleView('ENGINEER')}
              >
                Engineer View (§1324b)
              </button>
            </div>
          )}

          <button
            type="button"
            className="dg-btn dg-btn-sm"
            disabled={busyAction || loading}
            onClick={() => fetchPanelData(viewMode)}
          >
            Refresh
          </button>
        </div>
      </div>

      {notice && (
        <div className={`dg-banner ${notice.type === 'success' ? 'dg-banner-success' : 'dg-banner-info'}`}>
          <span>{notice.text}</span>
          {notice.jumpKey && (
            <button
              type="button"
              className="dg-btn dg-btn-sm dg-btn-primary"
              onClick={() => router.open(`/browse/${notice.jumpKey}`)}
            >
              Open {notice.jumpKey}
            </button>
          )}
        </div>
      )}

      {error && <div className="dg-banner dg-banner-error">{error}</div>}

      {/* Empty Project CTA if no demo loaded and ticket is unclassified */}
      {!data?.hasDemoProgram && eff?.regime === 'UNCONTROLLED' && (
        <div className="dg-banner dg-banner-info">
          <div>
            <strong>New project detected:</strong> Load our 5-ticket Aerospace &amp; Semiconductor Demo Program
            (Dr. Wei Chen EAR vs ITAR split + inherited Epic contamination) in 1 click.
          </div>
          <button
            type="button"
            className="dg-btn dg-btn-primary dg-btn-sm"
            disabled={busyAction}
            onClick={handleLoadDemoFromPanel}
          >
            {busyAction ? 'Loading Demo...' : 'Load Demo Program'}
          </button>
        </div>
      )}

      {/* Verdict Hero Card */}
      <div className={`dg-hero ${vMeta.heroClass}`}>
        <div className="dg-hero-top">
          <div className="dg-hero-top-left">
            <div className={`dg-verdict-icon tone-${vMeta.tone}`} aria-hidden="true">
              {vMeta.iconGlyph}
            </div>
            <div>
              <h3 className={`dg-hero-verdict tone-${vMeta.tone}`}>{vMeta.label}</h3>
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 7, marginBottom: 6 }}>
                <span className={`dg-badge ${regimeBadgeClass(eff?.regime)}`}>
                  {eff?.regime} · {eff?.controlCode}
                </span>
                {data?.inheritedFrom && (
                  <span className="dg-badge dg-badge-warning">
                    Inherited from {data.inheritedFrom.sourceKey}
                  </span>
                )}
                {(data?.labels || []).includes('deemed-export-hold') && (
                  <span className="dg-badge dg-badge-prohibited">deemed-export-hold</span>
                )}
              </div>
              <p style={{ margin: 0, fontSize: 13.5, fontWeight: 600, color: '#172b4d' }}>
                {evaluation?.publicReason}
              </p>
              {evaluation?.remediationAction && !evaluation?.allowed && (
                <p style={{ margin: '4px 0 0', fontSize: 12, color: '#ae2e24', fontWeight: 600 }}>
                  Action Required: {evaluation.remediationAction}
                </p>
              )}
            </div>
          </div>

          <div className="dg-penalty-box">
            <div className="dg-penalty-label">Statutory Penalty Exposure</div>
            <div
              className="dg-penalty-amount dg-mono"
              style={{ color: evaluation?.statutoryPenaltyMaxUsd > 0 ? '#ae2e24' : '#1f845a' }}
            >
              {formatUsd(evaluation?.statutoryPenaltyMaxUsd)}
            </div>
            <div style={{ fontSize: 10.5, color: '#626f86' }}>
              {eff?.regime === 'ITAR'
                ? '22 CFR §127.10 (per violation)'
                : eff?.regime === 'EAR' || eff?.regime === 'EAR99'
                  ? '15 CFR §6.3(c)(6) (per violation)'
                  : 'No statutory liability'}
            </div>
          </div>
        </div>

        <div className="dg-meta-grid">
          <div className="dg-meta-item">
            <div className="dg-meta-label">Evaluated Assignee</div>
            <div className="dg-meta-value">
              {data?.activeAssignee?.displayName || 'Unassigned'}
              {data?.activeAssignee?.isDemoAssignee && (
                <span style={{ fontSize: 11, color: '#626f86', fontWeight: 500 }}> (Demo Persona)</span>
              )}
            </div>
          </div>

          <div className="dg-meta-item">
            <div className="dg-meta-label">Control Scope</div>
            <div className="dg-meta-value">{eff?.title || 'Uncontrolled'}</div>
          </div>

          <div className="dg-meta-item">
            <div className="dg-meta-label">Workflow Gate Status</div>
            <div className="dg-meta-value" style={{ color: evaluation?.allowed ? '#1f845a' : '#ae2e24' }}>
              {evaluation?.allowed ? 'Transition Allowed' : 'Hard-Block Armed on Transition'}
            </div>
          </div>
        </div>

        {(evaluation?.statuteCitations || []).length > 0 && (
          <div className="dg-chips">
            {evaluation.statuteCitations.map((cite) => (
              <span key={cite} className="dg-chip">
                {cite}
              </span>
            ))}
            {evaluation.daysUntilLicenseExpiry !== undefined && evaluation.daysUntilLicenseExpiry !== null && (
              <span className="dg-chip" style={{ borderColor: '#f5cd47', background: '#fff7d6', color: '#974f0c' }}>
                License expires in {evaluation.daysUntilLicenseExpiry} day(s)
              </span>
            )}
          </div>
        )}
      </div>

      {/* Dual-National Legal Rule Breakdown vs 8 U.S.C. §1324b Privacy Shield */}
      <div className="dg-card">
        <div className="dg-card-header">
          <h3 className="dg-card-title">Statutory Rule Evaluation</h3>
          <span className={`dg-badge ${isRedacted ? 'dg-badge-unverified' : 'dg-badge-brand'}`}>
            {isRedacted ? '8 U.S.C. §1324b Redacted' : 'ECO Privileged Detail'}
          </span>
        </div>

        {isRedacted ? (
          <div className="dg-privacy-box">
            <strong>Privacy Separation Active (8 U.S.C. §1324b):</strong> Raw citizenship, national origin, and
            historical nationality details are stripped on the backend for standard engineering views. Only the
            actionable compliance verdict and legally cleared teammates are exposed.
          </div>
        ) : (
          <div className="dg-eco-box">
            <div style={{ marginBottom: 4 }}>
              <strong>Applied Rule:</strong> {formatRuleName(evaluation?.ecoDetail?.evaluatedRule)}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, fontSize: 12 }}>
              <span>
                <strong>Countries Evaluated:</strong>{' '}
                <code className="dg-mono">
                  {(evaluation?.ecoDetail?.countriesEvaluated || []).join(', ') || 'None'}
                </code>
              </span>
              <span>
                <strong>Triggering Country:</strong>{' '}
                <code
                  className="dg-mono"
                  style={{
                    color: (evaluation?.ecoDetail?.triggeringCountries || []).length > 0 ? '#ae2e24' : '#1f845a',
                    fontWeight: 700,
                  }}
                >
                  {(evaluation?.ecoDetail?.triggeringCountries || []).join(', ') || 'None (NLR / Exempt)'}
                </code>
              </span>
              {(evaluation?.ecoDetail?.triggeredControlReasons || []).length > 0 && (
                <span>
                  <strong>Control Columns:</strong>{' '}
                  <code className="dg-mono">{evaluation.ecoDetail.triggeredControlReasons.join(', ')}</code>
                </span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Transitive Inheritance Visualizer */}
      <InheritanceGraph
        issueKey={issueKey}
        effectiveClassification={eff}
        inheritedFrom={data?.inheritedFrom}
        inheritanceChain={data?.inheritanceChain}
        graphSource={data?.graphSource}
      />

      {/* 1-Click Remediation: Cleared Engineers */}
      <div className="dg-card">
        <div className="dg-card-header">
          <h3 className="dg-card-title">
            Cleared Engineers ({(data?.clearedEngineers || []).length})
          </h3>
          <span style={{ fontSize: 11.5, color: '#626f86' }}>
            1-Click Reassignment · Ranked US Person → NLR → Active License
          </span>
        </div>

        {(data?.clearedEngineers || []).length === 0 ? (
          <div style={{ fontSize: 12.5, color: '#626f86' }}>
            No cleared engineers found in the ECO roster for <strong className="dg-mono">{eff?.controlCode}</strong>.
            Add a U.S. Person or active BIS/DDTC authorization in the Export Control Tower.
          </div>
        ) : (
          <div className="dg-list">
            {data.clearedEngineers.map((eng) => {
              const isCurrent = data.activeAssignee?.memberId === eng.memberId;
              return (
                <div key={eng.memberId} className="dg-list-row">
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
                      <strong>{eng.displayName}</strong>
                      <span
                        className={`dg-badge ${
                          eng.verdict === 'CLEAR_WITH_WARNING' ? 'dg-badge-warning' : 'dg-badge-clear'
                        }`}
                      >
                        {eng.clearanceLabel}
                      </span>
                      {isCurrent && <span className="dg-badge dg-badge-brand">Current Assignee</span>}
                    </div>
                    <div style={{ fontSize: 11.5, color: '#626f86', marginTop: 2 }}>
                      {eng.department}
                      {eng.isSynthetic ? ' · Demo Roster' : ' · Jira User'}
                    </div>
                  </div>

                  <button
                    type="button"
                    className={`dg-btn dg-btn-sm ${isCurrent ? '' : 'dg-btn-success'}`}
                    disabled={busyAction || isCurrent}
                    onClick={() => handleReassign(eng.memberId, eng.displayName)}
                  >
                    {isCurrent ? 'Assigned' : '1-Click Reassign'}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Live What-If Assignee Simulator */}
      <WhatIfSimulator
        issueKey={issueKey}
        rosterOptions={data?.rosterOptions}
        viewMode={viewMode}
        busyAction={busyAction}
        onApplyAssignment={(memberId) => {
          const found = (data?.rosterOptions || []).find((p) => p.memberId === memberId);
          handleReassign(memberId, found?.displayName || memberId);
        }}
      />

      {/* ECO Quick Classification & SHA-256 Receipt Stamp */}
      <div className="dg-card" style={{ marginBottom: 0 }}>
        <div className="dg-card-header">
          <h3 className="dg-card-title">ECO Classification &amp; Tamper-Evident Audit Receipt</h3>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', justifyContent: 'space-between' }}>
          {data?.isEco && viewMode === 'ECO' ? (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', flex: '1 1 280px' }}>
              <select
                className="dg-select dg-mono"
                style={{ flex: '1 1 220px' }}
                value={selectedCode}
                onChange={(e) => setSelectedCode(e.target.value)}
              >
                {(data?.controlCodes || []).map((item) => (
                  <option key={item.code} value={item.code}>
                    [{item.regime}] {item.code} — {item.title.slice(0, 48)}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="dg-btn dg-btn-primary dg-btn-sm"
                disabled={busyAction}
                onClick={handleClassify}
              >
                Save Classification
              </button>
            </div>
          ) : (
            <span style={{ fontSize: 12, color: '#626f86' }}>
              Classification changes restricted to Export Control Officer (ECO).
            </span>
          )}

          <button
            type="button"
            className="dg-btn dg-btn-sm"
            disabled={busyAction}
            onClick={handleStampReceipt}
          >
            Stamp SHA-256 Receipt
          </button>
        </div>
      </div>
    </div>
  );
}
