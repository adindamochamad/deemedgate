export function formatUsd(amount) {
  const num = Number(amount || 0);
  return `$${num.toLocaleString('en-US')}`;
}

export function verdictMeta(verdict) {
  switch (verdict) {
    case 'CLEAR':
      return {
        label: 'CLEAR',
        badgeClass: 'dg-badge-clear',
        heroClass: 'dg-hero-clear',
        tone: 'clear',
        iconGlyph: '✓',
      };
    case 'CLEAR_WITH_WARNING':
      return {
        label: 'CLEAR — EXPIRING SOON',
        badgeClass: 'dg-badge-warning',
        heroClass: 'dg-hero-warning',
        tone: 'warn',
        iconGlyph: '!',
      };
    case 'LICENSE_REQUIRED':
      return {
        label: 'LICENSE REQUIRED',
        badgeClass: 'dg-badge-license',
        heroClass: 'dg-hero-license',
        tone: 'license',
        iconGlyph: '!',
      };
    case 'PROHIBITED':
      return {
        label: 'PROHIBITED',
        badgeClass: 'dg-badge-prohibited',
        heroClass: 'dg-hero-prohibited',
        tone: 'prohibited',
        iconGlyph: '✕',
      };
    case 'UNVERIFIED':
    default:
      return {
        label: 'UNVERIFIED — BLOCKED',
        badgeClass: 'dg-badge-unverified',
        heroClass: 'dg-hero-unverified',
        tone: 'unverified',
        iconGlyph: '?',
      };
  }
}

export function regimeBadgeClass(regime) {
  if (regime === 'ITAR') return 'dg-badge-itar';
  if (regime === 'EAR') return 'dg-badge-ear';
  if (regime === 'EAR99') return 'dg-badge-warning';
  if (regime === 'EXCLUDED') return 'dg-badge-clear';
  return 'dg-badge-neutral';
}

export function formatRuleName(rule) {
  switch (rule) {
    case 'US_PERSON_EXEMPT':
      return 'U.S. Person Exemption (15 CFR §772.1 / 22 CFR §120.62)';
    case 'EAR_LAST_NATIONALITY':
      return 'EAR Most-Recent Nationality Rule (15 CFR §734.13(b))';
    case 'ITAR_ALL_NATIONALITIES':
      return 'ITAR All Current & Prior Nationalities Rule (22 CFR §120.50(b))';
    case 'EXCLUDED':
      return 'Excluded / Uncontrolled (No License Required)';
    case 'FAIL_CLOSED':
      return 'Fail-Closed Policy (Unverified Profile)';
    default:
      return rule || 'Deterministic Evaluation';
  }
}

export function formatShortTimestamp(iso) {
  if (!iso) return '—';
  try {
    const d = new Date(iso);
    return d.toLocaleString('en-US', {
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
  } catch {
    return iso;
  }
}

export function daysUntilDate(dateStr) {
  if (!dateStr) return null;
  const ms = Date.parse(dateStr);
  if (Number.isNaN(ms)) return null;
  return Math.ceil((ms - Date.now()) / (24 * 60 * 60 * 1000));
}
