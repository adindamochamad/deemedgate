import {
  CONTROL_CODES,
  EAR_MAX_CIVIL_PENALTY_USD,
  ITAR_MAX_CIVIL_PENALTY_USD,
  LICENSE_EXPIRY_WARNING_DAYS,
  REGIME_STRICTNESS,
  US_PERSON_STATUSES,
  VALID_AUTH_TYPES,
  getControlCode,
  getCountry,
  getMaxPenaltyForRegime,
} from './regulations.js';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Parse a date input (Date or ISO string) into a UTC timestamp (ms).
 */
function parseDateMs(input) {
  if (input instanceof Date) return input.getTime();
  if (typeof input === 'string' && input.trim()) {
    // Date-only strings like "2026-12-20" should represent end-of-day UTC for expiry checks if needed,
    // or standard UTC midnight when parsed via Date.parse.
    const parsed = Date.parse(input);
    if (!Number.isNaN(parsed)) return parsed;
  }
  return Date.now();
}

/**
 * Normalize a ControlClassification object, filling defaults from regulations.js.
 */
export function normalizeClassification(classification) {
  if (!classification) {
    return {
      regime: 'UNCONTROLLED',
      controlCode: 'UNCONTROLLED',
      title: CONTROL_CODES.UNCONTROLLED.title,
      reasonForControl: [],
    };
  }

  const codeKey = typeof classification.controlCode === 'string'
    ? classification.controlCode.trim().toUpperCase()
    : 'UNCONTROLLED';
  const catalogEntry = getControlCode(codeKey);
  const regime = classification.regime || catalogEntry?.regime || 'UNCONTROLLED';
  const reasonForControl = Array.isArray(classification.reasonForControl) && classification.reasonForControl.length > 0
    ? [...new Set(classification.reasonForControl.map((r) => String(r).toUpperCase()))]
    : [...(catalogEntry?.reasonForControl ?? [])];

  return {
    ...classification,
    regime,
    controlCode: codeKey,
    title: classification.title || catalogEntry?.title || codeKey,
    reasonForControl,
  };
}

/**
 * Resolves the effective classification across a ticket's direct classification
 * and any inherited ancestor / linked issue / Confluence TCP spec / Teamwork Graph nodes.
 *
 * Precedence: ITAR (100) > EAR (80) > EAR99 (40) > EXCLUDED (20) > UNCONTROLLED (0)
 * Same-tier EAR classifications union their `reasonForControl` arrays so strictness
 * is NEVER downgraded.
 */
export function resolveEffectiveClassification(directClassification, inheritedNodes = [], selfKey = 'SELF') {
  const candidates = [];

  if (directClassification) {
    const normalizedDirect = normalizeClassification(directClassification);
    candidates.push({
      sourceType: 'SELF',
      sourceKey: selfKey,
      classification: normalizedDirect,
    });
  }

  for (const node of inheritedNodes || []) {
    if (!node || !node.classification) continue;
    const normalized = normalizeClassification(node.classification);
    if (normalized.regime === 'UNCONTROLLED') continue;
    candidates.push({
      sourceType: node.sourceType || 'LINKED_ISSUE',
      sourceKey: node.sourceKey || 'UNKNOWN',
      sourceUrl: node.sourceUrl,
      classification: normalized,
    });
  }

  if (candidates.length === 0) {
    return {
      effectiveClassification: normalizeClassification(null),
      inheritedFrom: null,
      inheritanceChain: [],
    };
  }

  let maxRank = -1;
  for (const candidate of candidates) {
    const rank = REGIME_STRICTNESS[candidate.classification.regime] ?? 0;
    if (rank > maxRank) maxRank = rank;
  }

  const topCandidates = candidates.filter(
    (c) => (REGIME_STRICTNESS[c.classification.regime] ?? 0) === maxRank,
  );

  const selfTop = topCandidates.find((c) => c.sourceType === 'SELF') || null;
  const inheritedTop = topCandidates.filter((c) => c.sourceType !== 'SELF');

  // Primary winner: prefer SELF if it is already at the highest tier, else first inherited top node
  let primary = selfTop || inheritedTop[0];
  let inheritedFrom = selfTop ? null : inheritedTop[0];

  // Union all reasonForControl at the top tier so EAR control columns are NEVER downgraded
  const mergedReasons = [];
  for (const node of topCandidates) {
    for (const reason of node.classification.reasonForControl || []) {
      if (!mergedReasons.includes(reason)) mergedReasons.push(reason);
    }
  }

  // If SELF was at top tier (e.g. EAR 3E001 [NS1, AT1]) but an inherited node added
  // extra control reasons (e.g. EAR 6E001 [NS1, MT1, RS1, AT1]), surface that inherited node!
  if (selfTop && inheritedTop.length > 0) {
    const selfReasonSet = new Set(selfTop.classification.reasonForControl || []);
    const stricterInherited = inheritedTop.find((node) =>
      (node.classification.reasonForControl || []).some((r) => !selfReasonSet.has(r)),
    );
    if (stricterInherited) {
      inheritedFrom = stricterInherited;
    }
  }

  const effectiveClassification = {
    ...primary.classification,
    reasonForControl: mergedReasons,
  };

  return {
    effectiveClassification,
    inheritedFrom,
    inheritanceChain: candidates,
  };
}

/**
 * Checks whether an ActiveAuthorization covers a given controlCode.
 */
function authorizationCoversCode(auth, controlCode) {
  if (!auth || !Array.isArray(auth.coveredCodes)) return false;
  const target = String(controlCode || '').trim().toUpperCase();
  return auth.coveredCodes.some((raw) => {
    const code = String(raw || '').trim().toUpperCase();
    if (code === '*' || code === target) return true;
    if (code.endsWith('*') && target.startsWith(code.slice(0, -1))) return true;
    return false;
  });
}

/**
 * Finds the best matching active (and if none active, most recent expired) authorization
 * for a given regime, controlCode, allowed types, and reference date.
 */
function findMatchingAuthorization(authorizations, controlCode, allowedTypes, refMs) {
  if (!Array.isArray(authorizations) || authorizations.length === 0) {
    return { active: null, expired: null, daysUntilExpiry: undefined };
  }

  let bestActive = null;
  let bestActiveDays = -Infinity;
  let latestExpired = null;
  let latestExpiredMs = -Infinity;

  for (const auth of authorizations) {
    if (!auth || !allowedTypes.includes(auth.type)) continue;
    if (!authorizationCoversCode(auth, controlCode)) continue;

    const validFromMs = auth.validFrom ? Date.parse(auth.validFrom) : -Infinity;
    const expiresAtMs = auth.expiresAt ? Date.parse(auth.expiresAt) : NaN;
    if (Number.isNaN(expiresAtMs)) continue;

    // Treat date-only expiry strings as valid through the end of that UTC day
    const adjustedExpiryMs = /^\d{4}-\d{2}-\d{2}$/.test(String(auth.expiresAt).trim())
      ? expiresAtMs + MS_PER_DAY - 1
      : expiresAtMs;

    if (refMs >= validFromMs && refMs <= adjustedExpiryMs) {
      const daysRemaining = Math.max(0, Math.ceil((adjustedExpiryMs - refMs) / MS_PER_DAY));
      if (daysRemaining > bestActiveDays) {
        bestActive = auth;
        bestActiveDays = daysRemaining;
      }
    } else if (refMs > adjustedExpiryMs && adjustedExpiryMs > latestExpiredMs) {
      latestExpired = auth;
      latestExpiredMs = adjustedExpiryMs;
    }
  }

  return {
    active: bestActive,
    expired: latestExpired,
    daysUntilExpiry: bestActive ? bestActiveDays : undefined,
  };
}

/**
 * Core deterministic EAR (15 CFR §734.13) & ITAR (22 CFR §120.50) Deemed Export Evaluator.
 * Returns full ECO-level evaluation; callers MUST pass through `redactEvaluationForRole`
 * before returning to non-ECO users or MCP clients (8 U.S.C. §1324b).
 */
export function evaluateDeemedExport({
  issueKey = 'UNKNOWN',
  classification,
  inheritedFrom = null,
  inheritanceChain = [],
  assigneeAccountId = null,
  assigneeProfile = null,
  referenceDate = new Date(),
}) {
  const refMs = parseDateMs(referenceDate);
  const evaluatedAt = new Date(refMs).toISOString();
  const effective = normalizeClassification(classification);
  const { regime, controlCode } = effective;

  const baseResult = {
    issueKey,
    effectiveClassification: effective,
    inheritedFrom,
    inheritanceChain,
    evaluatedAt,
  };

  // 1. Uncontrolled or Excluded (§734.7 Published / §734.8 Fundamental Research)
  if (regime === 'UNCONTROLLED' || regime === 'EXCLUDED') {
    const catalog = getControlCode(controlCode);
    const citations = regime === 'EXCLUDED' && catalog?.statute ? [catalog.statute] : [];
    return {
      ...baseResult,
      verdict: 'CLEAR',
      allowed: true,
      statutoryPenaltyMaxUsd: 0,
      statuteCitations: citations,
      ecoDetail: {
        evaluatedRule: 'EXCLUDED',
        countriesEvaluated: [],
        triggeringCountries: [],
        triggeredControlReasons: [],
      },
      publicReason:
        regime === 'EXCLUDED'
          ? `Work item is excluded from deemed export licensing under ${catalog?.statute || controlCode}.`
          : 'Work item is unclassified / non-technical — no export control restriction applies.',
      remediationAction: 'No action required.',
    };
  }

  // 2. Unassigned controlled ticket
  const isAssigned = Boolean(assigneeAccountId || assigneeProfile);
  if (!isAssigned) {
    return {
      ...baseResult,
      verdict: 'CLEAR',
      allowed: true,
      statutoryPenaltyMaxUsd: 0,
      statuteCitations: regime === 'ITAR' ? ['22 CFR §120.50(b)'] : ['15 CFR §734.13(b)'],
      ecoDetail: {
        evaluatedRule: 'EXCLUDED',
        countriesEvaluated: [],
        triggeringCountries: [],
        triggeredControlReasons: [],
      },
      publicReason: `Controlled work item (${controlCode}) is currently unassigned. DeemedGate will enforce clearance upon assignment or workflow transition.`,
      remediationAction: 'Select a cleared engineer from the recommended list before starting work.',
    };
  }

  // 3. Fail-Closed: Missing clearance profile or not ECO-verified
  if (!assigneeProfile || assigneeProfile.verifiedByEco !== true) {
    const maxPenalty = getMaxPenaltyForRegime(regime);
    const citations =
      regime === 'ITAR'
        ? ['22 CFR §120.50(b)', '22 CFR §127.10']
        : ['15 CFR §734.13(b)', '15 CFR §6.3(c)(6)'];
    return {
      ...baseResult,
      verdict: 'UNVERIFIED',
      allowed: false,
      statutoryPenaltyMaxUsd: maxPenalty,
      statuteCitations: citations,
      ecoDetail: {
        evaluatedRule: 'FAIL_CLOSED',
        countriesEvaluated: [],
        triggeringCountries: [],
        triggeredControlReasons: ['MISSING_OR_UNVERIFIED_CLEARANCE_PROFILE'],
      },
      publicReason: `Assignee lacks an Export Control Officer (ECO)-verified clearance profile for ${controlCode}. Access blocked under fail-closed compliance policy.`,
      remediationAction:
        'Reassign to a cleared engineer or request ECO verification in the Export Control Tower.',
    };
  }

  // 4. U.S. Person Exemption (15 CFR §772.1 / 22 CFR §120.62 / 8 U.S.C. §1324b(a)(3))
  if (US_PERSON_STATUSES.includes(assigneeProfile.usPersonStatus)) {
    return {
      ...baseResult,
      verdict: 'CLEAR',
      allowed: true,
      statutoryPenaltyMaxUsd: 0,
      statuteCitations: ['15 CFR §772.1', '22 CFR §120.62', '8 U.S.C. §1324b(a)(3)'],
      ecoDetail: {
        evaluatedRule: 'US_PERSON_EXEMPT',
        countriesEvaluated: ['US'],
        triggeringCountries: [],
        triggeredControlReasons: [],
      },
      publicReason: `Cleared: Assignee holds U.S. Person status (exempt from deemed export licensing for ${controlCode}).`,
      remediationAction: 'Cleared to proceed.',
    };
  }

  // 5. ITAR Regime (22 CFR §120.50(b) — evaluates ALL current & historical nationalities)
  if (regime === 'ITAR') {
    const rawCountries = [
      ...(Array.isArray(assigneeProfile.allCountries) ? assigneeProfile.allCountries : []),
      ...(assigneeProfile.mostRecentCountry ? [assigneeProfile.mostRecentCountry] : []),
    ];
    const allCountries = [...new Set(rawCountries.map((c) => String(c || '').trim().toUpperCase()).filter(Boolean))];

    if (allCountries.length === 0) {
      return {
        ...baseResult,
        verdict: 'UNVERIFIED',
        allowed: false,
        statutoryPenaltyMaxUsd: ITAR_MAX_CIVIL_PENALTY_USD,
        statuteCitations: ['22 CFR §120.50(b)', '22 CFR §127.10'],
        ecoDetail: {
          evaluatedRule: 'FAIL_CLOSED',
          countriesEvaluated: [],
          triggeringCountries: [],
          triggeredControlReasons: ['INCOMPLETE_NATIONALITY_RECORD'],
        },
        publicReason: `Assignee's clearance record is incomplete for ITAR ${controlCode} verification. Blocked fail-closed.`,
        remediationAction: 'Request ECO to complete the clearance record or reassign to a cleared engineer.',
      };
    }

    const unknownCountries = allCountries.filter((code) => !getCountry(code));
    if (unknownCountries.length > 0) {
      return {
        ...baseResult,
        verdict: 'UNVERIFIED',
        allowed: false,
        statutoryPenaltyMaxUsd: ITAR_MAX_CIVIL_PENALTY_USD,
        statuteCitations: ['22 CFR §120.50(b)', '22 CFR §127.10'],
        ecoDetail: {
          evaluatedRule: 'FAIL_CLOSED',
          countriesEvaluated: allCountries,
          triggeringCountries: unknownCountries,
          triggeredControlReasons: ['UNRECOGNIZED_COUNTRY_CODE'],
        },
        publicReason: `Assignee's clearance record requires ECO manual review for ITAR ${controlCode}. Blocked fail-closed.`,
        remediationAction: 'Escalate to Export Control Officer or reassign to a cleared engineer.',
      };
    }

    const proscribedCountries = allCountries.filter((code) => getCountry(code)?.itar126_1 === true);
    const { active, expired, daysUntilExpiry } = findMatchingAuthorization(
      assigneeProfile.authorizations,
      controlCode,
      VALID_AUTH_TYPES.DDTC,
      refMs,
    );

    if (active) {
      const isWarning = daysUntilExpiry <= LICENSE_EXPIRY_WARNING_DAYS;
      return {
        ...baseResult,
        verdict: isWarning ? 'CLEAR_WITH_WARNING' : 'CLEAR',
        allowed: true,
        statutoryPenaltyMaxUsd: 0,
        statuteCitations: ['22 CFR §120.50(b)', `DDTC Authorization ${active.id}`],
        matchedAuthorization: active,
        daysUntilLicenseExpiry: daysUntilExpiry,
        ecoDetail: {
          evaluatedRule: 'ITAR_ALL_NATIONALITIES',
          countriesEvaluated: allCountries,
          triggeringCountries: proscribedCountries,
          triggeredControlReasons: ['AUTHORIZED_BY_DDTC'],
        },
        publicReason: isWarning
          ? `Cleared via active DDTC authorization (${active.id}) for ${controlCode} — WARNING: expires in ${daysUntilExpiry} day(s).`
          : `Cleared via active DDTC authorization (${active.id}) for ${controlCode}.`,
        remediationAction: isWarning
          ? `Initiate DDTC renewal for ${active.id} before ${active.expiresAt}.`
          : 'Cleared to proceed.',
      };
    }

    if (proscribedCountries.length > 0) {
      return {
        ...baseResult,
        verdict: 'PROHIBITED',
        allowed: false,
        statutoryPenaltyMaxUsd: ITAR_MAX_CIVIL_PENALTY_USD,
        statuteCitations: ['22 CFR §120.50(b)', '22 CFR §126.1', '22 CFR §127.10'],
        ecoDetail: {
          evaluatedRule: 'ITAR_ALL_NATIONALITIES',
          countriesEvaluated: allCountries,
          triggeringCountries: proscribedCountries,
          triggeredControlReasons: ['ITAR_126_1_POLICY_OF_DENIAL'],
        },
        publicReason: expired
          ? `Blocked: ITAR ${controlCode} access is prohibited under 22 CFR §126.1 policy of denial (prior authorization ${expired.id} expired on ${expired.expiresAt}).`
          : `Blocked: ITAR ${controlCode} technical data cannot be released to this assignee (22 CFR §120.50(b) & §126.1 policy of denial).`,
        remediationAction: 'Reassign immediately to a cleared U.S. Person or DDTC-authorized engineer.',
      };
    }

    // Foreign person from non-§126.1 country still requires DDTC TAA / DSP-5 under ITAR
    return {
      ...baseResult,
      verdict: 'LICENSE_REQUIRED',
      allowed: false,
      statutoryPenaltyMaxUsd: ITAR_MAX_CIVIL_PENALTY_USD,
      statuteCitations: ['22 CFR §120.50(b)', '22 CFR §127.10'],
      ecoDetail: {
        evaluatedRule: 'ITAR_ALL_NATIONALITIES',
        countriesEvaluated: allCountries,
        triggeringCountries: allCountries,
        triggeredControlReasons: ['ITAR_DDTC_AUTHORIZATION_REQUIRED'],
      },
      publicReason: expired
        ? `Blocked: Prior DDTC authorization (${expired.id}) for ${controlCode} expired on ${expired.expiresAt}. Renewed DDTC authorization required.`
        : `Blocked: Active DDTC Technical Assistance Agreement (TAA) or DSP-5 license is required before releasing ITAR ${controlCode} technical data.`,
      remediationAction: 'Reassign to a cleared engineer or obtain an active DDTC TAA/DSP-5 authorization.',
    };
  }

  // 6. EAR Controlled Regime (15 CFR §734.13(b) — evaluates ONLY mostRecentCountry!)
  if (regime === 'EAR') {
    const recentCode = String(assigneeProfile.mostRecentCountry || '').trim().toUpperCase();
    const country = getCountry(recentCode);

    if (!country) {
      return {
        ...baseResult,
        verdict: 'UNVERIFIED',
        allowed: false,
        statutoryPenaltyMaxUsd: EAR_MAX_CIVIL_PENALTY_USD,
        statuteCitations: ['15 CFR §734.13(b)', '15 CFR §6.3(c)(6)'],
        ecoDetail: {
          evaluatedRule: 'FAIL_CLOSED',
          countriesEvaluated: recentCode ? [recentCode] : [],
          triggeringCountries: recentCode ? [recentCode] : [],
          triggeredControlReasons: ['UNRECOGNIZED_OR_MISSING_COUNTRY'],
        },
        publicReason: `Assignee's clearance record requires ECO review for EAR ${controlCode}. Blocked fail-closed.`,
        remediationAction: 'Request ECO to verify clearance record or reassign to a cleared engineer.',
      };
    }

    // E:1 / E:2 embargoed destination — only explicit BIS_LICENSE can authorize
    if (country.embargoedE1E2) {
      const { active, expired, daysUntilExpiry } = findMatchingAuthorization(
        assigneeProfile.authorizations,
        controlCode,
        ['BIS_LICENSE'],
        refMs,
      );

      if (active) {
        const isWarning = daysUntilExpiry <= LICENSE_EXPIRY_WARNING_DAYS;
        return {
          ...baseResult,
          verdict: isWarning ? 'CLEAR_WITH_WARNING' : 'CLEAR',
          allowed: true,
          statutoryPenaltyMaxUsd: 0,
          statuteCitations: ['15 CFR §734.13(b)', `BIS License ${active.id}`],
          matchedAuthorization: active,
          daysUntilLicenseExpiry: daysUntilExpiry,
          ecoDetail: {
            evaluatedRule: 'EAR_LAST_NATIONALITY',
            countriesEvaluated: [recentCode],
            triggeringCountries: [recentCode],
            triggeredControlReasons: ['AUTHORIZED_BY_BIS_LICENSE'],
          },
          publicReason: isWarning
            ? `Cleared via active BIS License (${active.id}) for ${controlCode} — WARNING: expires in ${daysUntilExpiry} day(s).`
            : `Cleared via active BIS License (${active.id}) for ${controlCode}.`,
          remediationAction: isWarning
            ? `Renew BIS License ${active.id} before ${active.expiresAt}.`
            : 'Cleared to proceed.',
        };
      }

      return {
        ...baseResult,
        verdict: 'PROHIBITED',
        allowed: false,
        statutoryPenaltyMaxUsd: EAR_MAX_CIVIL_PENALTY_USD,
        statuteCitations: [
          '15 CFR §734.13(b)',
          '15 CFR Part 740 Supp. No. 1 (E:1/E:2)',
          '15 CFR §6.3(c)(6)',
        ],
        ecoDetail: {
          evaluatedRule: 'EAR_LAST_NATIONALITY',
          countriesEvaluated: [recentCode],
          triggeringCountries: [recentCode],
          triggeredControlReasons: ['EAR_E1_E2_EMBARGO'],
        },
        publicReason: expired
          ? `Blocked: Deemed export of EAR ${controlCode} is prohibited under Country Group E:1/E:2 embargo (prior license ${expired.id} expired on ${expired.expiresAt}).`
          : `Blocked: Deemed export of EAR ${controlCode} is prohibited under Country Group E:1/E:2 embargoed destination rules.`,
        remediationAction: 'Reassign immediately to a cleared engineer.',
      };
    }

    // Standard BIS Commerce Country Chart column check (15 CFR Part 738 Supp. No. 1)
    const reasons = effective.reasonForControl || [];
    const triggeredReasons = reasons.filter((col) => country.bisChart?.[col] === true);

    if (triggeredReasons.length === 0) {
      return {
        ...baseResult,
        verdict: 'CLEAR',
        allowed: true,
        statutoryPenaltyMaxUsd: 0,
        statuteCitations: ['15 CFR §734.13(b)', '15 CFR Part 738 Supp. No. 1 (NLR)'],
        ecoDetail: {
          evaluatedRule: 'EAR_LAST_NATIONALITY',
          countriesEvaluated: [recentCode],
          triggeringCountries: [],
          triggeredControlReasons: [],
        },
        publicReason: `Cleared under EAR No License Required (NLR) for ${controlCode} per 15 CFR §734.13(b).`,
        remediationAction: 'Cleared to proceed.',
      };
    }

    // One or more BIS Country Chart columns marked X -> check active BIS License / Exception
    const { active, expired, daysUntilExpiry } = findMatchingAuthorization(
      assigneeProfile.authorizations,
      controlCode,
      VALID_AUTH_TYPES.BIS,
      refMs,
    );

    if (active) {
      const isWarning = daysUntilExpiry <= LICENSE_EXPIRY_WARNING_DAYS;
      return {
        ...baseResult,
        verdict: isWarning ? 'CLEAR_WITH_WARNING' : 'CLEAR',
        allowed: true,
        statutoryPenaltyMaxUsd: 0,
        statuteCitations: ['15 CFR §734.13(b)', `BIS Authorization ${active.id}`],
        matchedAuthorization: active,
        daysUntilLicenseExpiry: daysUntilExpiry,
        ecoDetail: {
          evaluatedRule: 'EAR_LAST_NATIONALITY',
          countriesEvaluated: [recentCode],
          triggeringCountries: [recentCode],
          triggeredControlReasons: triggeredReasons,
        },
        publicReason: isWarning
          ? `Cleared via active BIS authorization (${active.id}) for ${controlCode} — WARNING: expires in ${daysUntilExpiry} day(s).`
          : `Cleared via active BIS authorization (${active.id}) for ${controlCode}.`,
        remediationAction: isWarning
          ? `Initiate BIS license renewal for ${active.id} before ${active.expiresAt}.`
          : 'Cleared to proceed.',
      };
    }

    return {
      ...baseResult,
      verdict: 'LICENSE_REQUIRED',
      allowed: false,
      statutoryPenaltyMaxUsd: EAR_MAX_CIVIL_PENALTY_USD,
      statuteCitations: [
        '15 CFR §734.13(b)',
        '15 CFR Part 738 Supp. No. 1',
        '15 CFR §6.3(c)(6)',
      ],
      ecoDetail: {
        evaluatedRule: 'EAR_LAST_NATIONALITY',
        countriesEvaluated: [recentCode],
        triggeringCountries: [recentCode],
        triggeredControlReasons: triggeredReasons,
      },
      publicReason: expired
        ? `Blocked: Prior BIS export authorization (${expired.id}) for ${controlCode} expired on ${expired.expiresAt}. Active BIS license required.`
        : `Blocked: An active BIS deemed export license or qualifying license exception is required for ${controlCode} (${triggeredReasons.join(', ')}).`,
      remediationAction: 'Reassign to a cleared engineer or obtain an active BIS deemed export license.',
    };
  }

  // 7. EAR99 Regime (blocked ONLY for E:1 / E:2 embargoed destinations unless BIS License held)
  if (regime === 'EAR99') {
    const recentCode = String(assigneeProfile.mostRecentCountry || '').trim().toUpperCase();
    const country = getCountry(recentCode);

    if (!country) {
      return {
        ...baseResult,
        verdict: 'UNVERIFIED',
        allowed: false,
        statutoryPenaltyMaxUsd: EAR_MAX_CIVIL_PENALTY_USD,
        statuteCitations: ['15 CFR §734.13(b)', '15 CFR Part 746'],
        ecoDetail: {
          evaluatedRule: 'FAIL_CLOSED',
          countriesEvaluated: recentCode ? [recentCode] : [],
          triggeringCountries: recentCode ? [recentCode] : [],
          triggeredControlReasons: ['UNRECOGNIZED_OR_MISSING_COUNTRY'],
        },
        publicReason: 'Assignee clearance record requires ECO review for EAR99 verification. Blocked fail-closed.',
        remediationAction: 'Request ECO verification or reassign to a cleared engineer.',
      };
    }

    if (country.embargoedE1E2) {
      const { active, daysUntilExpiry } = findMatchingAuthorization(
        assigneeProfile.authorizations,
        'EAR99',
        ['BIS_LICENSE'],
        refMs,
      );

      if (active) {
        const isWarning = daysUntilExpiry <= LICENSE_EXPIRY_WARNING_DAYS;
        return {
          ...baseResult,
          verdict: isWarning ? 'CLEAR_WITH_WARNING' : 'CLEAR',
          allowed: true,
          statutoryPenaltyMaxUsd: 0,
          statuteCitations: ['15 CFR Part 746', `BIS License ${active.id}`],
          matchedAuthorization: active,
          daysUntilLicenseExpiry: daysUntilExpiry,
          ecoDetail: {
            evaluatedRule: 'EAR_LAST_NATIONALITY',
            countriesEvaluated: [recentCode],
            triggeringCountries: [recentCode],
            triggeredControlReasons: ['AUTHORIZED_BY_BIS_LICENSE'],
          },
          publicReason: isWarning
            ? `Cleared via active BIS License (${active.id}) for EAR99 — WARNING: expires in ${daysUntilExpiry} day(s).`
            : `Cleared via active BIS License (${active.id}) for EAR99.`,
          remediationAction: isWarning ? `Renew BIS License ${active.id} before ${active.expiresAt}.` : 'Cleared to proceed.',
        };
      }

      return {
        ...baseResult,
        verdict: 'PROHIBITED',
        allowed: false,
        statutoryPenaltyMaxUsd: EAR_MAX_CIVIL_PENALTY_USD,
        statuteCitations: ['15 CFR §734.13(b)', '15 CFR Part 746 (Embargoed Destinations)', '15 CFR §6.3(c)(6)'],
        ecoDetail: {
          evaluatedRule: 'EAR_LAST_NATIONALITY',
          countriesEvaluated: [recentCode],
          triggeringCountries: [recentCode],
          triggeredControlReasons: ['EAR_E1_E2_EMBARGO'],
        },
        publicReason: 'Blocked: EAR99 deemed export is prohibited for Country Group E:1/E:2 embargoed destinations without a specific BIS license.',
        remediationAction: 'Reassign immediately to a cleared engineer.',
      };
    }

    return {
      ...baseResult,
      verdict: 'CLEAR',
      allowed: true,
      statutoryPenaltyMaxUsd: 0,
      statuteCitations: ['15 CFR §734.13(b)', 'EAR99 (NLR)'],
      ecoDetail: {
        evaluatedRule: 'EAR_LAST_NATIONALITY',
        countriesEvaluated: [recentCode],
        triggeringCountries: [],
        triggeredControlReasons: [],
      },
      publicReason: 'Cleared under EAR99 No License Required (NLR).',
      remediationAction: 'Cleared to proceed.',
    };
  }

  // Fallback fail-closed for any unknown regime
  return {
    ...baseResult,
    verdict: 'UNVERIFIED',
    allowed: false,
    statutoryPenaltyMaxUsd: ITAR_MAX_CIVIL_PENALTY_USD,
    statuteCitations: ['15 CFR §734.13(b)', '22 CFR §120.50(b)'],
    ecoDetail: {
      evaluatedRule: 'FAIL_CLOSED',
      countriesEvaluated: [],
      triggeringCountries: [],
      triggeredControlReasons: ['UNKNOWN_REGIME'],
    },
    publicReason: `Unknown control regime "${regime}". Blocked fail-closed pending ECO review.`,
    remediationAction: 'Update ticket classification in the Export Control Tower.',
  };
}

/**
 * Finds and ranks all engineers in the ECO roster who are legally cleared
 * to work on the specified effective classification.
 * Ranking priority:
 *   1. U.S. Person (Exempt)
 *   2. EAR No License Required (NLR) / Excluded
 *   3. Active BIS/DDTC License (non-warning before expiring-soon warning)
 */
export function findClearedEngineers(classification, roster = [], referenceDate = new Date()) {
  const effective = normalizeClassification(classification);
  const candidates = [];

  for (const profile of roster || []) {
    if (!profile || !profile.memberId) continue;

    const evaluation = evaluateDeemedExport({
      issueKey: 'CANDIDATE_CHECK',
      classification: effective,
      assigneeAccountId: profile.memberId,
      assigneeProfile: profile,
      referenceDate,
    });

    if (!evaluation.allowed) continue;

    let priority = 3;
    let clearanceBasis = 'ACTIVE_LICENSE';
    let clearanceLabel = 'Active License';

    if (evaluation.ecoDetail?.evaluatedRule === 'US_PERSON_EXEMPT') {
      priority = 1;
      clearanceBasis = 'US_PERSON';
      clearanceLabel = 'US Person (Exempt)';
    } else if (evaluation.ecoDetail?.evaluatedRule === 'EXCLUDED') {
      priority = 2;
      clearanceBasis = 'EXCLUDED';
      clearanceLabel = 'Excluded / Uncontrolled';
    } else if (!evaluation.matchedAuthorization) {
      priority = 2;
      clearanceBasis = 'EAR_NLR';
      clearanceLabel = 'EAR NLR';
    } else if (evaluation.verdict === 'CLEAR_WITH_WARNING') {
      priority = 4;
      clearanceBasis = 'ACTIVE_LICENSE_EXPIRING';
      clearanceLabel = `Active License (${evaluation.daysUntilLicenseExpiry}d left)`;
    } else {
      priority = 3;
      clearanceBasis = 'ACTIVE_LICENSE';
      clearanceLabel = `Active License (${evaluation.matchedAuthorization.id})`;
    }

    candidates.push({
      memberId: profile.memberId,
      displayName: profile.displayName,
      department: profile.department || 'Engineering',
      isSynthetic: Boolean(profile.isSynthetic || String(profile.memberId).startsWith('demo-')),
      verdict: evaluation.verdict,
      clearanceBasis,
      clearanceLabel,
      authorizationId: evaluation.matchedAuthorization?.id ?? null,
      daysUntilLicenseExpiry: evaluation.daysUntilLicenseExpiry ?? null,
      priority,
    });
  }

  candidates.sort((a, b) => {
    if (a.priority !== b.priority) return a.priority - b.priority;
    return String(a.displayName || '').localeCompare(String(b.displayName || ''));
  });

  return candidates.map(({ priority: _priority, ...rest }) => rest);
}
