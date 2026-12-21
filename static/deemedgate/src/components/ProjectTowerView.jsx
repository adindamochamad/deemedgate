import { invoke, router } from '@forge/bridge';
import { useCallback, useEffect, useState } from 'react';
import { readDemoParams } from '../utils/demoParams.js';
import { formatUsd, regimeBadgeClass, verdictMeta } from '../utils/format.js';
import AuditLogTable from './AuditLogTable.jsx';
import McpInspector from './McpInspector.jsx';
import RosterManager from './RosterManager.jsx';

export default function ProjectTowerView({ context }) {
  const projectKey = context?.extension?.project?.key || '';
  const demoParams = readDemoParams();

  const [viewMode, setViewMode] = useState(demoParams.view || 'ECO');
  const [activeTab, setActiveTab] = useState(demoParams.tab || 'matrix');
  const [matrixFilter, setMatrixFilter] = useState('ALL');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [notice, setNotice] = useState(null);
  const [error, setError] = useState('');

  const fetchTower = useCallback(
    async (modeOverride) => {
      const activeMode = modeOverride || viewMode;
      setLoading(true);
      setError('');
      try {
        const res = await invoke('getProjectTowerData', {
          projectKey,
          viewMode: activeMode,
        });
        if (res?.error) {
          setError(res.error);
        } else {
          setData(res);
        }
      } catch (err) {
        setError(err?.message || 'Failed to load Export Control Tower.');
      } finally {
        setLoading(false);
      }
    },
    [projectKey, viewMode],
  );

  useEffect(() => {
    if (projectKey) {
      fetchTower(viewMode);
    }
  }, [projectKey, viewMode, fetchTower]);

  const handleLoadDemo = async () => {
    setSeeding(true);
    setNotice(null);
    setError('');
    const t0 = performance.now();
    try {
      const res = await invoke('loadDemoProgram', { projectKey });
      if (res?.error) {
        setError(res.error);
      } else {
        const elapsed = ((performance.now() - t0) / 1000).toFixed(1);
        setNotice({
          type: 'success',
          text: `Loaded Aerospace & Semiconductor Demo Program in ${elapsed}s! Created ${res.demoState?.issueKeys?.length || 5} issues (${res.demoState?.issueKeys?.join(', ')}) + encrypted ECO roster.`,
          itarKey: res.demoState?.issues?.itarProhibitedKey,
          earKey: res.demoState?.issues?.earEpicKey,
        });
        await fetchTower(viewMode);
      }
    } catch (err) {
      setError(err?.message || 'Failed to seed demo program.');
    } finally {
      setSeeding(false);
    }
  };

  const handleResetDemo = async () => {
    setSeeding(true);
    setNotice(null);
    setError('');
    try {
      const res = await invoke('resetDemoProgram', { projectKey });
      if (res?.error) {
        setError(res.error);
      } else {
        setNotice({
          type: 'info',
          text: `Reset complete — removed ${res.deletedCount || 0} demo issue(s) from ${projectKey}.`,
        });
        await fetchTower(viewMode);
      }
    } catch (err) {
      setError(err?.message || 'Failed to reset demo program.');
    } finally {
      setSeeding(false);
    }
  };

  const filteredMatrix = (data?.matrix || []).filter((row) => {
    if (matrixFilter === 'ALL') return true;
    if (matrixFilter === 'BLOCKED') return !row.allowed;
    if (matrixFilter === 'WARNING') return row.verdict === 'CLEAR_WITH_WARNING';
    if (matrixFilter === 'CLEAR') return row.allowed && row.regime !== 'UNCONTROLLED';
    if (matrixFilter === 'CONTROLLED') return row.regime !== 'UNCONTROLLED';
    return true;
  });

  if (loading && !data) {
    return (
      <div className="dg-container-tower">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: 24, color: '#626f86' }}>
          <span className="dg-spinner" />
          <span>Loading DeemedGate Export Control Tower for {projectKey}...</span>
        </div>
      </div>
    );
  }

  const kpis = data?.kpis || {};

  return (
    <div className="dg-container-tower">
      {/* Command Header */}
      <div className="dg-topbar" style={{ marginBottom: 18 }}>
        <div className="dg-brand-row">
          <img src="./deemedgate-icon.svg" alt="DeemedGate" className="dg-brand-mark" style={{ width: 34, height: 34 }} />
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <h1 className="dg-title dg-title-lg">DeemedGate Export Control Tower</h1>
              <span className="dg-badge dg-badge-clear">Runs on Atlassian · Zero Egress</span>
              <span className="dg-badge dg-badge-neutral dg-mono">{projectKey}</span>
            </div>
            <p className="dg-subtitle">
              Deterministic EAR (15 CFR §734.13) &amp; ITAR (22 CFR §120.50) Compliance Gate for Jira, Teamwork Graph &amp; Rovo MCP
            </p>
          </div>
        </div>

        <div className="dg-actions-row">
          {data?.isEco && (
            <div className="dg-segmented">
              <button
                type="button"
                className={viewMode === 'ECO' ? 'active' : ''}
                onClick={() => setViewMode('ECO')}
              >
                ECO Admin View
              </button>
              <button
                type="button"
                className={viewMode === 'ENGINEER' ? 'active' : ''}
                onClick={() => setViewMode('ENGINEER')}
              >
                Engineer View (§1324b)
              </button>
            </div>
          )}

          <button
            type="button"
            className="dg-btn dg-btn-primary"
            disabled={seeding}
            onClick={handleLoadDemo}
          >
            {seeding ? 'Seeding Program...' : '1-Click Load Demo Program'}
          </button>

          {data?.demoState && (
            <button
              type="button"
              className="dg-btn dg-btn-danger-ghost"
              disabled={seeding}
              onClick={handleResetDemo}
            >
              Reset Demo
            </button>
          )}

          <button type="button" className="dg-btn" disabled={loading || seeding} onClick={() => fetchTower(viewMode)}>
            Refresh
          </button>
        </div>
      </div>

      {notice && (
        <div className={`dg-banner ${notice.type === 'success' ? 'dg-banner-success' : 'dg-banner-info'}`}>
          <span>{notice.text}</span>
          <div style={{ display: 'flex', gap: 6 }}>
            {notice.earKey && (
              <button
                type="button"
                className="dg-btn dg-btn-sm"
                onClick={() => router.open(`/browse/${notice.earKey}`)}
              >
                Open EAR Clear ({notice.earKey})
              </button>
            )}
            {notice.itarKey && (
              <button
                type="button"
                className="dg-btn dg-btn-sm dg-btn-primary"
                onClick={() => router.open(`/browse/${notice.itarKey}`)}
              >
                Open ITAR Blocked ({notice.itarKey})
              </button>
            )}
          </div>
        </div>
      )}

      {error && <div className="dg-banner dg-banner-error">{error}</div>}

      {/* KPI Exposure Strip */}
      <div className="dg-kpi-grid">
        <div className="dg-kpi-card danger">
          <div className="dg-kpi-label">Statutory Exposure Prevented</div>
          <div className="dg-kpi-value dg-mono" style={{ color: kpis.totalExposureUsd > 0 ? '#ae2e24' : '#1f845a' }}>
            {formatUsd(kpis.totalExposureUsd)}
          </div>
          <div className="dg-kpi-sub">Active civil penalty exposure blocked</div>
        </div>

        <div className="dg-kpi-card danger">
          <div className="dg-kpi-label">Active Blocks / Violations</div>
          <div className="dg-kpi-value dg-mono">{kpis.blockedCount ?? 0}</div>
          <div className="dg-kpi-sub">Prohibited, missing license, or unverified</div>
        </div>

        <div className="dg-kpi-card brand">
          <div className="dg-kpi-label">Controlled Work Items</div>
          <div className="dg-kpi-value dg-mono">{kpis.controlledCount ?? 0}</div>
          <div className="dg-kpi-sub">Out of {kpis.totalIssues ?? 0} project issues scanned</div>
        </div>

        <div className="dg-kpi-card warn">
          <div className="dg-kpi-label">Expiring Licenses (&le;30d)</div>
          <div className="dg-kpi-value dg-mono">{kpis.expiringLicensesCount ?? 0}</div>
          <div className="dg-kpi-sub">{kpis.warningCount ?? 0} ticket(s) in warning window</div>
        </div>

        <div className="dg-kpi-card purple">
          <div className="dg-kpi-label">Unverified Assignees</div>
          <div className="dg-kpi-value dg-mono">{kpis.unverifiedCount ?? 0}</div>
          <div className="dg-kpi-sub">Enforced fail-closed until ECO verified</div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="dg-tabs">
        <button
          type="button"
          className={`dg-tab ${activeTab === 'matrix' ? 'active' : ''}`}
          onClick={() => setActiveTab('matrix')}
        >
          Exposure Matrix ({(data?.matrix || []).length})
        </button>
        <button
          type="button"
          className={`dg-tab ${activeTab === 'roster' ? 'active' : ''}`}
          onClick={() => setActiveTab('roster')}
        >
          ECO Clearance Roster &amp; Licenses ({(data?.roster || []).length})
        </button>
        <button
          type="button"
          className={`dg-tab ${activeTab === 'mcp' ? 'active' : ''}`}
          onClick={() => setActiveTab('mcp')}
        >
          Rovo MCP &amp; Graph Inspector
        </button>
        <button
          type="button"
          className={`dg-tab ${activeTab === 'audit' ? 'active' : ''}`}
          onClick={() => setActiveTab('audit')}
        >
          SHA-256 Audit Trail ({(data?.auditReceipts || []).length})
        </button>
      </div>

      {/* Tab 1: Exposure Matrix */}
      {activeTab === 'matrix' && (
        <div>
          <div className="dg-topbar" style={{ marginBottom: 10 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {[
                { key: 'ALL', label: 'All Issues' },
                { key: 'BLOCKED', label: `Blocked (${kpis.blockedCount ?? 0})` },
                { key: 'WARNING', label: `Expiring Warning (${kpis.warningCount ?? 0})` },
                { key: 'CONTROLLED', label: `Controlled (${kpis.controlledCount ?? 0})` },
                { key: 'CLEAR', label: 'Cleared' },
              ].map((f) => (
                <button
                  key={f.key}
                  type="button"
                  className={`dg-btn dg-btn-sm ${matrixFilter === f.key ? 'dg-btn-primary' : ''}`}
                  onClick={() => setMatrixFilter(f.key)}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <span style={{ fontSize: 12, color: '#626f86' }}>
              Click any Issue Key to open the DeemedGate Issue Panel &amp; test transitions
            </span>
          </div>

          {filteredMatrix.length === 0 ? (
            <div className="dg-empty">
              <strong>No issues match this filter in {projectKey}.</strong>
              <p style={{ margin: '6px 0 12px', fontSize: 12.5 }}>
                Click <strong>1-Click Load Demo Program</strong> above to seed a complete 5-ticket Aerospace &amp; Semiconductor scenario in under 5 seconds.
              </p>
              <button type="button" className="dg-btn dg-btn-primary" disabled={seeding} onClick={handleLoadDemo}>
                {seeding ? 'Seeding Program...' : '1-Click Load Demo Program'}
              </button>
            </div>
          ) : (
            <div className="dg-table-wrap">
              <table className="dg-table">
                <thead>
                  <tr>
                    <th>Issue</th>
                    <th>Summary &amp; Status</th>
                    <th>Effective Control</th>
                    <th>Lineage</th>
                    <th>Assignee</th>
                    <th>Verdict</th>
                    <th>Max Penalty</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredMatrix.map((row) => {
                    const vMeta = verdictMeta(row.verdict);
                    return (
                      <tr key={row.issueKey}>
                        <td>
                          <button
                            type="button"
                            className="dg-link-btn"
                            onClick={() => router.open(`/browse/${row.issueKey}`)}
                          >
                            {row.issueKey}
                          </button>
                        </td>
                        <td style={{ maxWidth: 320 }}>
                          <div style={{ fontWeight: 600, color: '#172b4d' }}>{row.summary}</div>
                          <div style={{ fontSize: 11.5, color: '#626f86', marginTop: 2 }}>
                            {row.issueTypeName} · {row.statusName}
                            {(row.labels || []).includes('deemed-export-hold') && (
                              <span style={{ marginLeft: 6, color: '#ae2e24', fontWeight: 700 }}>
                                [deemed-export-hold]
                              </span>
                            )}
                          </div>
                        </td>
                        <td>
                          <span className={`dg-badge ${regimeBadgeClass(row.regime)}`}>
                            {row.regime} · {row.controlCode}
                          </span>
                        </td>
                        <td style={{ fontSize: 12 }}>
                          {row.inheritedFrom ? (
                            <span className="dg-badge dg-badge-warning">
                              Inherited ← {row.inheritedFrom.sourceKey}
                            </span>
                          ) : (
                            <span style={{ color: '#626f86' }}>Direct</span>
                          )}
                        </td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{row.assigneeName}</div>
                          {row.ecoDetail && viewMode === 'ECO' && (row.ecoDetail.countriesEvaluated || []).length > 0 && (
                            <div className="dg-mono" style={{ fontSize: 11, color: '#626f86' }}>
                              Evaluated: {row.ecoDetail.countriesEvaluated.join(', ')}
                            </div>
                          )}
                        </td>
                        <td>
                          <span className={`dg-badge ${vMeta.badgeClass}`}>{vMeta.label}</span>
                          {row.daysUntilLicenseExpiry !== null && row.daysUntilLicenseExpiry <= 30 && (
                            <div style={{ fontSize: 11, color: '#974f0c', fontWeight: 600, marginTop: 2 }}>
                              Expires in {row.daysUntilLicenseExpiry}d
                            </div>
                          )}
                        </td>
                        <td
                          className="dg-mono"
                          style={{
                            fontWeight: 700,
                            color: row.statutoryPenaltyMaxUsd > 0 ? '#ae2e24' : '#1f845a',
                          }}
                        >
                          {formatUsd(row.statutoryPenaltyMaxUsd)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Tab 2: ECO Clearance Roster */}
      {activeTab === 'roster' && (
        <RosterManager
          roster={data?.roster}
          assignableUsers={data?.assignableUsers}
          countries={data?.countries}
          isEco={data?.isEco}
          effectiveRole={data?.effectiveRole}
          onRefresh={() => fetchTower(viewMode)}
        />
      )}

      {/* Tab 3: Rovo MCP & Teamwork Graph Inspector */}
      {activeTab === 'mcp' && (
        <McpInspector
          projectKey={projectKey}
          matrix={data?.matrix}
          controlCodes={data?.controlCodes}
          autorun={demoParams.autorun}
          initialIssueKey={demoParams.issue}
          initialTool={demoParams.tool}
        />
      )}

      {/* Tab 4: SHA-256 Audit Trail */}
      {activeTab === 'audit' && <AuditLogTable receipts={data?.auditReceipts} />}
    </div>
  );
}
