import { invoke } from '@forge/bridge';
import { useEffect, useRef, useState } from 'react';

const TOOLS = new Set([
  'check-deemed-export',
  'find-cleared-engineers',
  'audit-project-exposure',
  'explain-regime-rule',
]);

export default function McpInspector({
  projectKey,
  matrix = [],
  controlCodes = [],
  autorun = false,
  initialIssueKey = '',
  initialTool = '',
}) {
  const defaultIssue = matrix.find((m) => m.verdict === 'PROHIBITED')?.issueKey || matrix[0]?.issueKey || '';
  const [toolName, setToolName] = useState(TOOLS.has(initialTool) ? initialTool : 'check-deemed-export');
  const [issueKey, setIssueKey] = useState(initialIssueKey || defaultIssue);
  const [candidateAccountId, setCandidateAccountId] = useState('');
  const [controlCode, setControlCode] = useState('USML-IV');
  const [mostRecentCountry, setMostRecentCountry] = useState('CA');
  const [priorCountriesCsv, setPriorCountriesCsv] = useState('CN');
  const [output, setOutput] = useState(null);
  const [running, setRunning] = useState(false);
  const [copied, setCopied] = useState(false);
  const autorunStarted = useRef(false);

  const runTool = async () => {
    setRunning(true);
    setCopied(false);
    try {
      let inputs = {};
      if (toolName === 'check-deemed-export') {
        inputs = {
          issueKey: issueKey || defaultIssue,
          ...(candidateAccountId.trim() ? { candidateAccountId: candidateAccountId.trim() } : {}),
        };
      } else if (toolName === 'find-cleared-engineers') {
        inputs = { issueKey: issueKey || defaultIssue };
      } else if (toolName === 'audit-project-exposure') {
        inputs = { projectKey };
      } else if (toolName === 'explain-regime-rule') {
        inputs = {
          controlCode,
          mostRecentCountry,
          priorCountriesCsv,
        };
      }

      const res = await invoke('runMcpInspectorTool', { toolName, inputs });
      setOutput(res?.result || res);
    } catch (err) {
      setOutput({ error: err?.message || 'MCP tool invocation failed.' });
    } finally {
      setRunning(false);
    }
  };

  useEffect(() => {
    if (!autorun || autorunStarted.current) return;
    if ((toolName === 'check-deemed-export' || toolName === 'find-cleared-engineers') && !(issueKey || defaultIssue)) {
      return;
    }
    autorunStarted.current = true;
    runTool();
  }, [autorun, toolName, issueKey, defaultIssue]);

  const copyJson = async () => {
    if (!output) return;
    try {
      await navigator.clipboard.writeText(JSON.stringify(output, null, 2));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore if clipboard blocked
    }
  };

  return (
    <div>
      <div className="dg-banner dg-banner-info">
        <div>
          <strong>Atlassian Rovo MCP Server (<code className="dg-mono">rovo:mcp</code>) — 4 Deterministic Read-Only Tools:</strong>{' '}
          Invokes the exact backend MCP action handlers used by Rovo Studio, Cursor, and Claude Code agents via <code className="dg-mono">SKILL.md</code>.
          Zero external LLM calls; all roster outputs strictly redacted under <strong>8 U.S.C. §1324b</strong>.
        </div>
      </div>

      <div className="dg-card">
        <div className="dg-form-grid">
          <div className="dg-field">
            <label>MCP Tool</label>
            <select
              className="dg-select dg-mono"
              value={toolName}
              onChange={(e) => {
                setToolName(e.target.value);
                setOutput(null);
              }}
            >
              <option value="check-deemed-export">check-deemed-export</option>
              <option value="find-cleared-engineers">find-cleared-engineers</option>
              <option value="audit-project-exposure">audit-project-exposure</option>
              <option value="explain-regime-rule">explain-regime-rule</option>
            </select>
          </div>

          {(toolName === 'check-deemed-export' || toolName === 'find-cleared-engineers') && (
            <div className="dg-field">
              <label>Issue Key</label>
              {matrix.length > 0 ? (
                <select
                  className="dg-select dg-mono"
                  value={issueKey || defaultIssue}
                  onChange={(e) => setIssueKey(e.target.value)}
                >
                  {matrix.map((row) => (
                    <option key={row.issueKey} value={row.issueKey}>
                      {row.issueKey} — {row.controlCode} ({row.verdict})
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  className="dg-input dg-mono"
                  value={issueKey}
                  onChange={(e) => setIssueKey(e.target.value)}
                  placeholder="e.g., AERO-2"
                />
              )}
            </div>
          )}

          {toolName === 'check-deemed-export' && (
            <div className="dg-field">
              <label>Candidate Member ID (Optional)</label>
              <input
                className="dg-input dg-mono"
                value={candidateAccountId}
                onChange={(e) => setCandidateAccountId(e.target.value)}
                placeholder="e.g., demo-wei-chen or demo-marcus-vance"
              />
            </div>
          )}

          {toolName === 'audit-project-exposure' && (
            <div className="dg-field">
              <label>Project Key</label>
              <input className="dg-input dg-mono" value={projectKey} readOnly />
            </div>
          )}

          {toolName === 'explain-regime-rule' && (
            <>
              <div className="dg-field">
                <label>Control Code</label>
                <select
                  className="dg-select dg-mono"
                  value={controlCode}
                  onChange={(e) => setControlCode(e.target.value)}
                >
                  {controlCodes
                    .filter((c) => c.regime !== 'UNCONTROLLED')
                    .map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.code} ({c.regime})
                      </option>
                    ))}
                </select>
              </div>
              <div className="dg-field">
                <label>Most Recent Country (ISO-2)</label>
                <input
                  className="dg-input dg-mono"
                  value={mostRecentCountry}
                  onChange={(e) => setMostRecentCountry(e.target.value)}
                  placeholder="CA"
                />
              </div>
              <div className="dg-field">
                <label>Prior Citizenships CSV</label>
                <input
                  className="dg-input dg-mono"
                  value={priorCountriesCsv}
                  onChange={(e) => setPriorCountriesCsv(e.target.value)}
                  placeholder="CN"
                />
              </div>
            </>
          )}
        </div>

        <div style={{ marginTop: 12, display: 'flex', gap: 8, alignItems: 'center' }}>
          <button type="button" className="dg-btn dg-btn-primary" disabled={running} onClick={runTool}>
            {running ? 'Executing MCP Tool...' : `Run ${toolName}`}
          </button>
          {output && (
            <button type="button" className="dg-btn" onClick={copyJson}>
              {copied ? 'Copied JSON!' : 'Copy JSON'}
            </button>
          )}
        </div>
      </div>

      {output && (
        <pre className="dg-code-block">{JSON.stringify(output, null, 2)}</pre>
      )}
    </div>
  );
}
