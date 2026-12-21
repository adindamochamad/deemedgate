import { invoke } from '@forge/bridge';
import { useState } from 'react';
import { daysUntilDate } from '../utils/format.js';

const EMPTY_FORM = {
  memberId: '',
  displayName: '',
  department: 'Aerospace Engineering',
  usPersonStatus: 'FOREIGN_PERSON',
  mostRecentCountry: 'CA',
  allCountriesCsv: 'CA',
  verifiedByEco: true,
  isSynthetic: false,
  authorizations: [],
};

const EMPTY_LICENSE = {
  id: '',
  authority: 'BIS',
  type: 'BIS_LICENSE',
  coveredCodesCsv: '3E001',
  validFrom: new Date().toISOString().slice(0, 10),
  expiresAt: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
  notes: '',
};

export default function RosterManager({
  roster = [],
  assignableUsers = [],
  countries = [],
  isEco,
  effectiveRole,
  onRefresh,
}) {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [licenseDraft, setLicenseDraft] = useState(EMPTY_LICENSE);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const isRedactedView = effectiveRole !== 'ECO';

  const startNew = () => {
    setForm({
      ...EMPTY_FORM,
      memberId: `eng-${Date.now().toString(36)}`,
    });
    setLicenseDraft(EMPTY_LICENSE);
    setEditing(true);
    setFeedback('');
    setError('');
  };

  const startEdit = (profile) => {
    setForm({
      memberId: profile.memberId,
      displayName: profile.displayName || '',
      department: profile.department || 'Engineering',
      usPersonStatus: profile.usPersonStatus || 'FOREIGN_PERSON',
      mostRecentCountry: profile.mostRecentCountry || 'US',
      allCountriesCsv: Array.isArray(profile.allCountries)
        ? profile.allCountries.join(', ')
        : profile.mostRecentCountry || '',
      verifiedByEco: Boolean(profile.verifiedByEco),
      isSynthetic: Boolean(profile.isSynthetic),
      authorizations: Array.isArray(profile.authorizations) ? [...profile.authorizations] : [],
    });
    setLicenseDraft(EMPTY_LICENSE);
    setEditing(true);
    setFeedback('');
    setError('');
  };

  const pickRealJiraUser = (accountId) => {
    const user = assignableUsers.find((u) => u.accountId === accountId);
    if (!user) return;
    setForm((prev) => ({
      ...prev,
      memberId: user.accountId,
      displayName: user.displayName,
      isSynthetic: false,
    }));
  };

  const addAuthorization = () => {
    if (!licenseDraft.id.trim()) return;
    const codes = licenseDraft.coveredCodesCsv
      .split(',')
      .map((s) => s.trim().toUpperCase())
      .filter(Boolean);
    if (codes.length === 0) return;

    const authority = licenseDraft.type.startsWith('DDTC') || licenseDraft.type.startsWith('ITAR') ? 'DDTC' : 'BIS';
    const nextAuth = {
      id: licenseDraft.id.trim().toUpperCase(),
      authority,
      type: licenseDraft.type,
      coveredCodes: codes,
      validFrom: licenseDraft.validFrom,
      expiresAt: licenseDraft.expiresAt,
      notes: licenseDraft.notes.trim(),
    };

    setForm((prev) => ({
      ...prev,
      authorizations: [...prev.authorizations, nextAuth],
    }));
    setLicenseDraft({ ...EMPTY_LICENSE, id: '' });
  };

  const removeAuthorization = (index) => {
    setForm((prev) => ({
      ...prev,
      authorizations: prev.authorizations.filter((_, idx) => idx !== index),
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.memberId.trim() || !form.displayName.trim()) {
      setError('Member ID and Display Name are required.');
      return;
    }

    setSaving(true);
    setError('');
    setFeedback('');

    const mostRecent = (form.mostRecentCountry || 'US').trim().toUpperCase();
    const parsedAll = form.allCountriesCsv
      .split(',')
      .map((s) => s.trim().toUpperCase())
      .filter(Boolean);
    if (!parsedAll.includes(mostRecent)) {
      parsedAll.unshift(mostRecent);
    }

    try {
      const res = await invoke('saveRosterProfile', {
        profile: {
          memberId: form.memberId.trim(),
          displayName: form.displayName.trim(),
          department: form.department.trim() || 'Engineering',
          isSynthetic: form.isSynthetic,
          usPersonStatus: form.usPersonStatus,
          mostRecentCountry: mostRecent,
          allCountries: parsedAll,
          authorizations: form.authorizations,
          verifiedByEco: form.verifiedByEco,
        },
      });
      if (res?.error) {
        setError(res.error);
      } else {
        setFeedback(`Saved encrypted clearance profile for ${form.displayName}.`);
        setEditing(false);
        await onRefresh();
      }
    } catch (err) {
      setError(err?.message || 'Failed to save clearance profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (memberId, name) => {
    setSaving(true);
    setError('');
    try {
      const res = await invoke('deleteRosterProfile', { memberId });
      if (res?.error) {
        setError(res.error);
      } else {
        setFeedback(`Removed ${name} from ECO Clearance Roster.`);
        await onRefresh();
      }
    } catch (err) {
      setError(err?.message || 'Failed to delete profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="dg-topbar" style={{ marginBottom: 12 }}>
        <div>
          <strong style={{ fontSize: 14 }}>Encrypted Personnel Clearance Roster</strong>
          <div style={{ fontSize: 12, color: '#626f86' }}>
            Stored via Atlassian Forge <code className="dg-mono">kvs.setSecret()</code> (encrypted at rest, zero external egress).
          </div>
        </div>
        {isEco && !isRedactedView && (
          <button type="button" className="dg-btn dg-btn-primary" onClick={startNew}>
            + Add Personnel / License
          </button>
        )}
      </div>

      {isRedactedView && (
        <div className="dg-privacy-box" style={{ marginBottom: 12 }}>
          <strong>8 U.S.C. §1324b Privacy Redaction Active (Engineer View):</strong> Citizenship, U.S. Person immigration
          status, and nationality history are masked on the server before reaching the browser. Switch to{' '}
          <strong>ECO Admin View</strong> to manage clearance records.
        </div>
      )}

      {feedback && <div className="dg-banner dg-banner-success">{feedback}</div>}
      {error && <div className="dg-banner dg-banner-error">{error}</div>}

      {editing && !isRedactedView && (
        <form className="dg-card" onSubmit={handleSave} style={{ borderColor: '#0c66e4' }}>
          <div className="dg-card-header">
            <h3 className="dg-card-title">Edit Encrypted Clearance Profile</h3>
            <button type="button" className="dg-btn dg-btn-sm" onClick={() => setEditing(false)}>
              Cancel
            </button>
          </div>

          {assignableUsers.length > 0 && (
            <div className="dg-field" style={{ marginBottom: 10 }}>
              <label>Quick-Link Real Jira Site User (Optional)</label>
              <select
                className="dg-select"
                value={assignableUsers.some((u) => u.accountId === form.memberId) ? form.memberId : ''}
                onChange={(e) => pickRealJiraUser(e.target.value)}
              >
                <option value="">— Or enter custom/demo member below —</option>
                {assignableUsers.map((u) => (
                  <option key={u.accountId} value={u.accountId}>
                    {u.displayName} ({u.accountId})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="dg-form-grid">
            <div className="dg-field">
              <label>Display Name</label>
              <input
                className="dg-input"
                value={form.displayName}
                onChange={(e) => setForm({ ...form, displayName: e.target.value })}
                placeholder="e.g., Dr. Wei Chen"
                required
              />
            </div>

            <div className="dg-field">
              <label>Member / Jira Account ID</label>
              <input
                className="dg-input dg-mono"
                value={form.memberId}
                onChange={(e) => setForm({ ...form, memberId: e.target.value })}
                required
              />
            </div>

            <div className="dg-field">
              <label>Department</label>
              <input
                className="dg-input"
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
              />
            </div>

            <div className="dg-field">
              <label>U.S. Person Status (15 CFR §772.1 / 22 CFR §120.62)</label>
              <select
                className="dg-select"
                value={form.usPersonStatus}
                onChange={(e) => setForm({ ...form, usPersonStatus: e.target.value })}
              >
                <option value="US_CITIZEN">U.S. Citizen (Exempt)</option>
                <option value="US_LPR_GREEN_CARD">Lawful Permanent Resident / Green Card (Exempt)</option>
                <option value="US_PROTECTED_PERSON">Protected Individual — 8 U.S.C. §1324b(a)(3) (Exempt)</option>
                <option value="FOREIGN_PERSON">Foreign Person (Subject to EAR &amp; ITAR)</option>
              </select>
            </div>

            <div className="dg-field">
              <label>Most Recent Citizenship/PR (EAR §734.13)</label>
              <select
                className="dg-select"
                value={form.mostRecentCountry}
                onChange={(e) => setForm({ ...form, mostRecentCountry: e.target.value })}
              >
                {countries.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} — {c.name}
                    {c.itar126_1 ? ' (§126.1)' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="dg-field">
              <label>All Current &amp; Prior Countries CSV (ITAR §120.50)</label>
              <input
                className="dg-input dg-mono"
                value={form.allCountriesCsv}
                onChange={(e) => setForm({ ...form, allCountriesCsv: e.target.value })}
                placeholder="e.g., CA, CN"
              />
            </div>
          </div>

          <div style={{ marginTop: 10 }}>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 600 }}>
              <input
                type="checkbox"
                checked={form.verifiedByEco}
                onChange={(e) => setForm({ ...form, verifiedByEco: e.target.checked })}
              />
              ECO-Verified Clearance Record (unchecked triggers fail-closed UNVERIFIED block)
            </label>
          </div>

          {/* Authorizations / Licenses Editor */}
          <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid #dfe1e6' }}>
            <strong style={{ fontSize: 12.5 }}>Active BIS Licenses &amp; DDTC Authorizations (TAA / DSP-5 / §126.18)</strong>

            {form.authorizations.length > 0 && (
              <div className="dg-list" style={{ marginTop: 8, marginBottom: 10 }}>
                {form.authorizations.map((auth, idx) => (
                  <div key={`${auth.id}-${idx}`} className="dg-list-row">
                    <div style={{ fontSize: 12 }}>
                      <strong className="dg-mono">{auth.id}</strong> ({auth.type}) · Codes:{' '}
                      <span className="dg-mono">{(auth.coveredCodes || []).join(', ')}</span> · Expires:{' '}
                      <span className="dg-mono">{auth.expiresAt}</span>
                    </div>
                    <button
                      type="button"
                      className="dg-btn dg-btn-sm dg-btn-danger-ghost"
                      onClick={() => removeAuthorization(idx)}
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="dg-form-grid" style={{ marginTop: 8 }}>
              <div className="dg-field">
                <label>License / TAA Number</label>
                <input
                  className="dg-input dg-mono"
                  placeholder="BIS-D1049281 or DDTC-TAA-2026-01"
                  value={licenseDraft.id}
                  onChange={(e) => setLicenseDraft({ ...licenseDraft, id: e.target.value })}
                />
              </div>
              <div className="dg-field">
                <label>Authorization Type</label>
                <select
                  className="dg-select"
                  value={licenseDraft.type}
                  onChange={(e) => setLicenseDraft({ ...licenseDraft, type: e.target.value })}
                >
                  <option value="BIS_LICENSE">BIS Deemed Export License</option>
                  <option value="EAR_STA">EAR License Exception STA</option>
                  <option value="EAR_TSR">EAR License Exception TSR</option>
                  <option value="DDTC_TAA">DDTC Technical Assistance Agreement (TAA)</option>
                  <option value="DDTC_DSP5">DDTC DSP-5 License</option>
                  <option value="ITAR_126_18_VETTING">ITAR §126.18 Dual-National Vetting</option>
                </select>
              </div>
              <div className="dg-field">
                <label>Covered Codes CSV</label>
                <input
                  className="dg-input dg-mono"
                  placeholder="3E001, 3E002 or USML-IV"
                  value={licenseDraft.coveredCodesCsv}
                  onChange={(e) => setLicenseDraft({ ...licenseDraft, coveredCodesCsv: e.target.value })}
                />
              </div>
              <div className="dg-field">
                <label>Expiry Date</label>
                <input
                  type="date"
                  className="dg-input dg-mono"
                  value={licenseDraft.expiresAt}
                  onChange={(e) => setLicenseDraft({ ...licenseDraft, expiresAt: e.target.value })}
                />
              </div>
            </div>

            <div style={{ marginTop: 8 }}>
              <button type="button" className="dg-btn dg-btn-sm" onClick={addAuthorization}>
                + Attach Authorization
              </button>
            </div>
          </div>

          <div style={{ marginTop: 14, display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button type="button" className="dg-btn" onClick={() => setEditing(false)}>
              Cancel
            </button>
            <button type="submit" className="dg-btn dg-btn-primary" disabled={saving}>
              {saving ? 'Encrypting & Saving...' : 'Save to Encrypted KVS'}
            </button>
          </div>
        </form>
      )}

      {roster.length === 0 ? (
        <div className="dg-empty">
          <strong>ECO Clearance Roster is empty.</strong>
          <p style={{ margin: '6px 0 0', fontSize: 12.5 }}>
            Click <strong>Load Demo Program</strong> above to seed the 5 aerospace &amp; semiconductor engineer profiles, or add real Jira users manually.
          </p>
        </div>
      ) : (
        <div className="dg-table-wrap">
          <table className="dg-table">
            <thead>
              <tr>
                <th>Engineer</th>
                <th>Verification</th>
                <th>U.S. Person / Nationalities</th>
                <th>BIS &amp; DDTC Authorizations</th>
                {!isRedactedView && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {roster.map((person) => (
                <tr key={person.memberId}>
                  <td>
                    <div style={{ fontWeight: 700 }}>{person.displayName}</div>
                    <div style={{ fontSize: 11.5, color: '#626f86' }}>
                      {person.department}
                      {person.isSynthetic ? ' · Demo Persona' : ' · Jira User'}
                    </div>
                  </td>
                  <td>
                    {person.verifiedByEco ? (
                      <span className="dg-badge dg-badge-clear">ECO Verified</span>
                    ) : (
                      <span className="dg-badge dg-badge-unverified">Unverified (Fail-Closed)</span>
                    )}
                  </td>
                  <td>
                    {isRedactedView ? (
                      <span className="dg-badge dg-badge-unverified">Redacted (8 U.S.C. §1324b)</span>
                    ) : (
                      <div style={{ fontSize: 12 }}>
                        <div>
                          <strong>{person.usPersonStatus}</strong>
                        </div>
                        <div style={{ fontSize: 11.5, color: '#44546f', marginTop: 2 }}>
                          EAR Latest: <code className="dg-mono">{person.mostRecentCountry || '—'}</code> · ITAR All:{' '}
                          <code className="dg-mono">{(person.allCountries || []).join(', ') || '—'}</code>
                        </div>
                      </div>
                    )}
                  </td>
                  <td>
                    {isRedactedView ? (
                      <span style={{ fontSize: 12, color: '#44546f' }}>
                        {person.activeAuthorizationCount || 0} authorization(s) on file
                      </span>
                    ) : (person.authorizations || []).length === 0 ? (
                      <span style={{ color: '#626f86', fontSize: 12 }}>None</span>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                        {person.authorizations.map((auth) => {
                          const days = daysUntilDate(auth.expiresAt);
                          const isExpired = days !== null && days < 0;
                          const isSoon = days !== null && days >= 0 && days <= 30;
                          return (
                            <div key={auth.id} style={{ fontSize: 11.5 }}>
                              <code className="dg-mono" style={{ fontWeight: 700 }}>{auth.id}</code>{' '}
                              <span className="dg-mono">({(auth.coveredCodes || []).join(',')})</span>{' '}
                              {isExpired ? (
                                <span className="dg-badge dg-badge-prohibited">Expired {auth.expiresAt}</span>
                              ) : isSoon ? (
                                <span className="dg-badge dg-badge-warning">Expires in {days}d</span>
                              ) : (
                                <span className="dg-badge dg-badge-clear">Valid thru {auth.expiresAt}</span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </td>
                  {!isRedactedView && (
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button type="button" className="dg-btn dg-btn-sm" onClick={() => startEdit(person)}>
                          Edit
                        </button>
                        <button
                          type="button"
                          className="dg-btn dg-btn-sm dg-btn-danger-ghost"
                          disabled={saving}
                          onClick={() => handleDelete(person.memberId, person.displayName)}
                        >
                          Remove
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
