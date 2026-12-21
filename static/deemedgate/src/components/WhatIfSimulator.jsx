import { invoke } from '@forge/bridge';
import { useState } from 'react';
import { formatRuleName, formatUsd, verdictMeta } from '../utils/format.js';

export default function WhatIfSimulator({
  issueKey,
  rosterOptions = [],
  viewMode,
  onApplyAssignment,
  busyAction,
}) {
  const [selectedId, setSelectedId] = useState(rosterOptions[0]?.memberId || '');
  const [simResult, setSimResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const runSimulation = async (memberId) => {
    const targetId = memberId || selectedId;
    if (!targetId) return;
    setLoading(true);
    setError('');
    try {
      const res = await invoke('simulateWhatIf', {
        issueKey,
        candidateMemberId: targetId,
        viewMode,
      });
      if (res?.error) {
        setError(res.error);
      } else {
        setSimResult(res);
      }
    } catch (err) {
      setError(err?.message || 'Simulation failed.');
    } finally {
      setLoading(false);
    }
  };

  if (!rosterOptions || rosterOptions.length === 0) {
    return null;
  }

  const evalData = simResult?.evaluation || null;
  const meta = evalData ? verdictMeta(evalData.verdict) : null;

  return (
    <div className="dg-card">
      <div className="dg-card-header">
        <h3 className="dg-card-title">Live What-If Assignee Simulator</h3>
        <span style={{ fontSize: 11.5, color: '#626f86' }}>Preview EAR/ITAR outcome before assigning</span>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
        <select
          className="dg-select"
          style={{ flex: '1 1 210px' }}
          value={selectedId}
          onChange={(e) => {
            const val = e.target.value;
            setSelectedId(val);
            runSimulation(val);
          }}
        >
          <option value="">Select an engineer to simulate...</option>
          {rosterOptions.map((person) => (
            <option key={person.memberId} value={person.memberId}>
              {person.displayName} — {person.department}
              {person.verifiedByEco ? '' : ' (Unverified)'}
            </option>
          ))}
        </select>

        <button
          type="button"
          className="dg-btn"
          disabled={!selectedId || loading}
          onClick={() => runSimulation(selectedId)}
        >
          {loading ? 'Simulating...' : 'Simulate Clearance'}
        </button>
      </div>

      {error && (
        <div className="dg-banner dg-banner-error" style={{ marginTop: 10, marginBottom: 0 }}>
          {error}
        </div>
      )}

      {evalData && meta && (
        <div
          style={{
            marginTop: 10,
            padding: '10px 12px',
            borderRadius: 6,
            border: '1px solid #dfe1e6',
            background: '#f7f8f9',
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8, alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <strong>{simResult.candidateName}</strong>
              <span className={`dg-badge ${meta.badgeClass}`}>{meta.label}</span>
            </div>
            <span className="dg-mono" style={{ fontSize: 12, fontWeight: 700, color: evalData.allowed ? '#1f845a' : '#ae2e24' }}>
              Exposure: {formatUsd(evalData.statutoryPenaltyMaxUsd)}
            </span>
          </div>

          <p style={{ margin: '6px 0 0', fontSize: 12.5, color: '#172b4d' }}>{evalData.publicReason}</p>

          {evalData.ecoDetail && !evalData.privacyRedacted ? (
            <div style={{ marginTop: 6, fontSize: 11.5, color: '#44546f' }}>
              <strong>ECO Rule:</strong> {formatRuleName(evalData.ecoDetail.evaluatedRule)} ·{' '}
              <strong>Evaluated:</strong>{' '}
              <span className="dg-mono">{(evalData.ecoDetail.countriesEvaluated || []).join(', ') || 'None'}</span>
              {evalData.ecoDetail.triggeringCountries?.length > 0 && (
                <>
                  {' '}· <strong>Triggered:</strong>{' '}
                  <span className="dg-mono" style={{ color: '#ae2e24', fontWeight: 700 }}>
                    {evalData.ecoDetail.triggeringCountries.join(', ')}
                  </span>
                </>
              )}
            </div>
          ) : (
            <div style={{ marginTop: 6, fontSize: 11, color: '#5e4db2' }}>
              Citizenship details redacted per <strong>8 U.S.C. §1324b</strong>.
            </div>
          )}

          {onApplyAssignment && (
            <div style={{ marginTop: 8, display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className={`dg-btn dg-btn-sm ${evalData.allowed ? 'dg-btn-success' : 'dg-btn-danger-ghost'}`}
                disabled={busyAction}
                onClick={() => onApplyAssignment(simResult.candidateMemberId)}
              >
                {evalData.allowed
                  ? `Assign ${simResult.candidateName} (Cleared)`
                  : `Assign ${simResult.candidateName} (Will Trigger Hold/Block)`}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
