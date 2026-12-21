/**
 * 8 U.S.C. §1324b Anti-Discrimination Privacy Redaction Layer
 *
 * Ensures raw citizenship, nationality country codes, and immigration status
 * are strictly confined to Export Control Officer (ECO) views and NEVER leak
 * into standard Jira user panels, issue comments, audit logs, or MCP agent responses.
 */

const SENSITIVE_KEYS = new Set([
  'ecoDetail',
  'mostRecentCountry',
  'allCountries',
  'countriesEvaluated',
  'triggeringCountries',
  'usPersonStatus',
]);

/**
 * Recursively strips any sensitive citizenship/nationality keys from an object graph.
 */
function deepStripSensitive(value) {
  if (Array.isArray(value)) {
    return value.map((item) => deepStripSensitive(item));
  }
  if (value && typeof value === 'object') {
    const out = {};
    for (const [key, val] of Object.entries(value)) {
      if (SENSITIVE_KEYS.has(key)) continue;
      out[key] = deepStripSensitive(val);
    }
    return out;
  }
  return value;
}

/**
 * Redacts an EvaluationResult according to caller role ('ECO' | 'ENGINEER' | 'MCP').
 * Default is fail-safe REDACTED unless role === 'ECO'.
 */
export function redactEvaluationForRole(evaluation, role = 'ENGINEER') {
  if (!evaluation || typeof evaluation !== 'object') return evaluation;

  if (role === 'ECO') {
    return {
      ...evaluation,
      privacyRedacted: false,
    };
  }

  const sanitized = deepStripSensitive(evaluation);

  // Also ensure matchedAuthorization does not leak free-text notes containing nationalities
  if (sanitized.matchedAuthorization) {
    sanitized.matchedAuthorization = {
      id: sanitized.matchedAuthorization.id,
      authority: sanitized.matchedAuthorization.authority,
      type: sanitized.matchedAuthorization.type,
      coveredCodes: sanitized.matchedAuthorization.coveredCodes,
      expiresAt: sanitized.matchedAuthorization.expiresAt,
    };
  }

  return {
    ...sanitized,
    privacyRedacted: true,
    redactionStatute: '8 U.S.C. §1324b',
  };
}

/**
 * Redacts a ClearanceProfile for non-ECO consumers (lists & MCP responses).
 * Only ECO receives citizenship, US Person status, and full authorization notes.
 */
export function redactProfileForRole(profile, role = 'ENGINEER') {
  if (!profile || typeof profile !== 'object') return null;

  if (role === 'ECO') {
    return { ...profile };
  }

  return {
    memberId: profile.memberId,
    displayName: profile.displayName,
    department: profile.department || 'Engineering',
    isSynthetic: Boolean(profile.isSynthetic || String(profile.memberId).startsWith('demo-')),
    verifiedByEco: Boolean(profile.verifiedByEco),
    activeAuthorizationCount: Array.isArray(profile.authorizations) ? profile.authorizations.length : 0,
    privacyRedacted: true,
    redactionStatute: '8 U.S.C. §1324b',
  };
}

/**
 * Redacts a list of cleared engineers for non-ECO / MCP consumers.
 * Never includes country codes or immigration status strings.
 */
export function redactClearedEngineersForRole(candidates = [], role = 'ENGINEER') {
  return (candidates || []).map((candidate) => {
    const clean = deepStripSensitive(candidate);
    if (role === 'ECO') {
      return clean;
    }
    return {
      memberId: clean.memberId,
      displayName: clean.displayName,
      department: clean.department,
      isSynthetic: Boolean(clean.isSynthetic),
      verdict: clean.verdict,
      clearanceBasis: clean.clearanceBasis,
      clearanceLabel: clean.clearanceLabel,
      authorizationId: clean.authorizationId ?? null,
      daysUntilLicenseExpiry: clean.daysUntilLicenseExpiry ?? null,
      privacyRedacted: true,
    };
  });
}
