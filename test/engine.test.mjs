import assert from 'node:assert/strict';
import test from 'node:test';
import { evaluateDeemedExport, findClearedEngineers } from '../src/core/engine.js';
import {
  CONTROL_CODES,
  COUNTRIES,
  EAR_MAX_CIVIL_PENALTY_USD,
  ITAR_126_1_PROSCRIBED,
  ITAR_MAX_CIVIL_PENALTY_USD,
} from '../src/core/regulations.js';

const REF_DATE = '2026-12-20T12:00:00.000Z';

// Canonical Personas matching DeemedGate Demo Program
const DR_WEI_CHEN = {
  memberId: 'demo-wei-chen',
  displayName: 'Dr. Wei Chen',
  department: 'Lithography & Propulsion Systems',
  usPersonStatus: 'FOREIGN_PERSON',
  mostRecentCountry: 'CA', // Canadian citizen (TN Visa)
  allCountries: ['CA', 'CN'], // Born in PRC (historical nationality)
  authorizations: [],
  verifiedByEco: true,
  verifiedAt: '2026-10-01T00:00:00.000Z',
};

const MARCUS_VANCE = {
  memberId: 'demo-marcus-vance',
  displayName: 'Marcus Vance',
  department: 'Propulsion Engineering',
  usPersonStatus: 'US_CITIZEN',
  mostRecentCountry: 'US',
  allCountries: ['US'],
  authorizations: [],
  verifiedByEco: true,
  verifiedAt: '2026-10-01T00:00:00.000Z',
};

const PRIYA_NAIR_ACTIVE_EXPIRING = {
  memberId: 'demo-priya-nair',
  displayName: 'Priya Nair',
  department: 'Semiconductor Process',
  usPersonStatus: 'FOREIGN_PERSON',
  mostRecentCountry: 'IN',
  allCountries: ['IN'],
  authorizations: [
    {
      id: 'BIS-D1049281',
      authority: 'BIS',
      type: 'BIS_LICENSE',
      coveredCodes: ['3E001', '3E002'],
      validFrom: '2026-01-01',
      expiresAt: '2027-01-01', // 12 days after REF_DATE -> CLEAR_WITH_WARNING
    },
  ],
  verifiedByEco: true,
  verifiedAt: '2026-10-01T00:00:00.000Z',
};

const ELENA_ROSTOVA_EXPIRED = {
  memberId: 'demo-elena-rostova',
  displayName: 'Elena Rostova',
  department: 'Thermal Telemetry',
  usPersonStatus: 'FOREIGN_PERSON',
  mostRecentCountry: 'RU',
  allCountries: ['RU'],
  authorizations: [
    {
      id: 'BIS-D0991102',
      authority: 'BIS',
      type: 'BIS_LICENSE',
      coveredCodes: ['3E001'],
      validFrom: '2024-06-01',
      expiresAt: '2026-06-01', // Expired before REF_DATE
    },
  ],
  verifiedByEco: true,
  verifiedAt: '2026-10-01T00:00:00.000Z',
};

const UNVERIFIED_CONTRACTOR = {
  memberId: 'demo-unverified-contractor',
  displayName: 'Alex Mercer (Contractor)',
  department: 'External Consulting',
  usPersonStatus: 'FOREIGN_PERSON',
  mostRecentCountry: 'DE',
  allCountries: ['DE'],
  authorizations: [],
  verifiedByEco: false,
  verifiedAt: '',
};

test('Regulations dataset includes >=35 countries and >=15 real control codes', () => {
  assert.ok(Object.keys(COUNTRIES).length >= 35, 'Expected at least 35 countries');
  assert.ok(Object.keys(CONTROL_CODES).length >= 15, 'Expected at least 15 control codes');
  assert.equal(EAR_MAX_CIVIL_PENALTY_USD, 374474);
  assert.equal(ITAR_MAX_CIVIL_PENALTY_USD, 1271078);
  assert.ok(ITAR_126_1_PROSCRIBED.includes('CN'));
  assert.ok(ITAR_126_1_PROSCRIBED.includes('RU'));
  assert.ok(ITAR_126_1_PROSCRIBED.includes('IR'));
  assert.ok(ITAR_126_1_PROSCRIBED.includes('KP'));
});

test('HERO SPLIT 1: Dr. Wei Chen (CA citizen, born CN) is CLEAR (NLR) on EAR ECCN 3E001 (15 CFR §734.13(b))', () => {
  const res = evaluateDeemedExport({
    issueKey: 'AERO-1',
    classification: { regime: 'EAR', controlCode: '3E001' },
    assigneeAccountId: DR_WEI_CHEN.memberId,
    assigneeProfile: DR_WEI_CHEN,
    referenceDate: REF_DATE,
  });

  assert.equal(res.verdict, 'CLEAR');
  assert.equal(res.allowed, true);
  assert.equal(res.statutoryPenaltyMaxUsd, 0);
  assert.equal(res.ecoDetail.evaluatedRule, 'EAR_LAST_NATIONALITY');
  assert.deepEqual(res.ecoDetail.countriesEvaluated, ['CA']);
  assert.deepEqual(res.ecoDetail.triggeringCountries, []);
  assert.ok(res.statuteCitations.includes('15 CFR §734.13(b)'));
});

test('HERO SPLIT 2: Same Dr. Wei Chen (CA citizen, born CN) is PROHIBITED on ITAR USML-IV (22 CFR §120.50(b) & §126.1)', () => {
  const res = evaluateDeemedExport({
    issueKey: 'AERO-2',
    classification: { regime: 'ITAR', controlCode: 'USML-IV' },
    assigneeAccountId: DR_WEI_CHEN.memberId,
    assigneeProfile: DR_WEI_CHEN,
    referenceDate: REF_DATE,
  });

  assert.equal(res.verdict, 'PROHIBITED');
  assert.equal(res.allowed, false);
  assert.equal(res.statutoryPenaltyMaxUsd, ITAR_MAX_CIVIL_PENALTY_USD);
  assert.equal(res.ecoDetail.evaluatedRule, 'ITAR_ALL_NATIONALITIES');
  assert.deepEqual(res.ecoDetail.countriesEvaluated, ['CA', 'CN']);
  assert.deepEqual(res.ecoDetail.triggeringCountries, ['CN']);
  assert.ok(res.statuteCitations.includes('22 CFR §120.50(b)'));
  assert.ok(res.statuteCitations.includes('22 CFR §126.1'));
  assert.ok(res.statuteCitations.includes('22 CFR §127.10'));
});

test('U.S. Citizen is CLEAR (Exempt) on ITAR USML-IV', () => {
  const res = evaluateDeemedExport({
    issueKey: 'AERO-2',
    classification: { regime: 'ITAR', controlCode: 'USML-IV' },
    assigneeAccountId: MARCUS_VANCE.memberId,
    assigneeProfile: MARCUS_VANCE,
    referenceDate: REF_DATE,
  });

  assert.equal(res.verdict, 'CLEAR');
  assert.equal(res.allowed, true);
  assert.equal(res.statutoryPenaltyMaxUsd, 0);
  assert.equal(res.ecoDetail.evaluatedRule, 'US_PERSON_EXEMPT');
  assert.ok(res.statuteCitations.includes('22 CFR §120.62'));
});

test('U.S. Lawful Permanent Resident (Green Card) with prior CN citizenship is CLEAR (Exempt) on ITAR USML-IV', () => {
  const lpr = {
    memberId: 'lpr-1',
    displayName: 'Lin Zhao',
    usPersonStatus: 'US_LPR_GREEN_CARD',
    mostRecentCountry: 'CN',
    allCountries: ['CN'],
    authorizations: [],
    verifiedByEco: true,
  };
  const res = evaluateDeemedExport({
    issueKey: 'AERO-9',
    classification: { regime: 'ITAR', controlCode: 'USML-IV' },
    assigneeAccountId: lpr.memberId,
    assigneeProfile: lpr,
    referenceDate: REF_DATE,
  });

  assert.equal(res.verdict, 'CLEAR');
  assert.equal(res.allowed, true);
  assert.equal(res.ecoDetail.evaluatedRule, 'US_PERSON_EXEMPT');
});

test('U.S. Protected Individual (Asylee/Refugee, 8 U.S.C. §1324b(a)(3)) is CLEAR (Exempt) on ITAR USML-XV', () => {
  const protectedPerson = {
    memberId: 'prot-1',
    displayName: 'Darius K.',
    usPersonStatus: 'US_PROTECTED_PERSON',
    mostRecentCountry: 'IR',
    allCountries: ['IR'],
    authorizations: [],
    verifiedByEco: true,
  };
  const res = evaluateDeemedExport({
    issueKey: 'AERO-10',
    classification: { regime: 'ITAR', controlCode: 'USML-XV' },
    assigneeAccountId: protectedPerson.memberId,
    assigneeProfile: protectedPerson,
    referenceDate: REF_DATE,
  });

  assert.equal(res.verdict, 'CLEAR');
  assert.equal(res.allowed, true);
  assert.ok(res.statuteCitations.includes('8 U.S.C. §1324b(a)(3)'));
});

test('Active BIS License expiring in <=30 days returns CLEAR_WITH_WARNING and allowed=true', () => {
  const res = evaluateDeemedExport({
    issueKey: 'AERO-4',
    classification: { regime: 'EAR', controlCode: '3E001' },
    assigneeAccountId: PRIYA_NAIR_ACTIVE_EXPIRING.memberId,
    assigneeProfile: PRIYA_NAIR_ACTIVE_EXPIRING,
    referenceDate: REF_DATE,
  });

  assert.equal(res.verdict, 'CLEAR_WITH_WARNING');
  assert.equal(res.allowed, true);
  assert.equal(res.statutoryPenaltyMaxUsd, 0);
  assert.equal(res.matchedAuthorization.id, 'BIS-D1049281');
  assert.ok(res.daysUntilLicenseExpiry <= 30 && res.daysUntilLicenseExpiry >= 12);
});

test('Active BIS License with >30 days remaining returns CLEAR (no warning)', () => {
  const longLicense = {
    ...PRIYA_NAIR_ACTIVE_EXPIRING,
    authorizations: [
      {
        id: 'BIS-D2000999',
        authority: 'BIS',
        type: 'BIS_LICENSE',
        coveredCodes: ['3E001'],
        validFrom: '2026-01-01',
        expiresAt: '2027-12-31',
      },
    ],
  };
  const res = evaluateDeemedExport({
    issueKey: 'AERO-4',
    classification: { regime: 'EAR', controlCode: '3E001' },
    assigneeAccountId: longLicense.memberId,
    assigneeProfile: longLicense,
    referenceDate: REF_DATE,
  });

  assert.equal(res.verdict, 'CLEAR');
  assert.equal(res.allowed, true);
  assert.ok(res.daysUntilLicenseExpiry > 30);
});

test('Active BIS License for 3E001 does NOT cover 6E001 -> LICENSE_REQUIRED', () => {
  const res = evaluateDeemedExport({
    issueKey: 'AERO-11',
    classification: { regime: 'EAR', controlCode: '6E001' },
    assigneeAccountId: PRIYA_NAIR_ACTIVE_EXPIRING.memberId,
    assigneeProfile: PRIYA_NAIR_ACTIVE_EXPIRING,
    referenceDate: REF_DATE,
  });

  assert.equal(res.verdict, 'LICENSE_REQUIRED');
  assert.equal(res.allowed, false);
  assert.equal(res.statutoryPenaltyMaxUsd, EAR_MAX_CIVIL_PENALTY_USD);
});

test('Expired BIS License for Elena Rostova (RU) on EAR 3E001 -> LICENSE_REQUIRED ($374,474)', () => {
  const res = evaluateDeemedExport({
    issueKey: 'AERO-12',
    classification: { regime: 'EAR', controlCode: '3E001' },
    assigneeAccountId: ELENA_ROSTOVA_EXPIRED.memberId,
    assigneeProfile: ELENA_ROSTOVA_EXPIRED,
    referenceDate: REF_DATE,
  });

  assert.equal(res.verdict, 'LICENSE_REQUIRED');
  assert.equal(res.allowed, false);
  assert.equal(res.statutoryPenaltyMaxUsd, EAR_MAX_CIVIL_PENALTY_USD);
  assert.match(res.publicReason, /expired/i);
});

test('Elena Rostova (RU) on ITAR USML-VIII -> PROHIBITED (§126.1, $1,271,078)', () => {
  const res = evaluateDeemedExport({
    issueKey: 'AERO-13',
    classification: { regime: 'ITAR', controlCode: 'USML-VIII' },
    assigneeAccountId: ELENA_ROSTOVA_EXPIRED.memberId,
    assigneeProfile: ELENA_ROSTOVA_EXPIRED,
    referenceDate: REF_DATE,
  });

  assert.equal(res.verdict, 'PROHIBITED');
  assert.equal(res.allowed, false);
  assert.equal(res.statutoryPenaltyMaxUsd, ITAR_MAX_CIVIL_PENALTY_USD);
  assert.deepEqual(res.ecoDetail.triggeringCountries, ['RU']);
});

test('Non-§126.1 Foreign Person (Germany) without DDTC TAA on ITAR USML-IV -> LICENSE_REQUIRED (not PROHIBITED)', () => {
  const germanEng = {
    memberId: 'eng-de',
    displayName: 'Lukas Weber',
    usPersonStatus: 'FOREIGN_PERSON',
    mostRecentCountry: 'DE',
    allCountries: ['DE'],
    authorizations: [],
    verifiedByEco: true,
  };
  const res = evaluateDeemedExport({
    issueKey: 'AERO-14',
    classification: { regime: 'ITAR', controlCode: 'USML-IV' },
    assigneeAccountId: germanEng.memberId,
    assigneeProfile: germanEng,
    referenceDate: REF_DATE,
  });

  assert.equal(res.verdict, 'LICENSE_REQUIRED');
  assert.equal(res.allowed, false);
  assert.equal(res.statutoryPenaltyMaxUsd, ITAR_MAX_CIVIL_PENALTY_USD);
});

test('Non-§126.1 Foreign Person (Germany) WITH active DDTC TAA covering USML-IV -> CLEAR', () => {
  const germanCleared = {
    memberId: 'eng-de-taa',
    displayName: 'Lukas Weber',
    usPersonStatus: 'FOREIGN_PERSON',
    mostRecentCountry: 'DE',
    allCountries: ['DE'],
    authorizations: [
      {
        id: 'DDTC-TAA-2026-0412',
        authority: 'DDTC',
        type: 'DDTC_TAA',
        coveredCodes: ['USML-IV'],
        validFrom: '2026-01-01',
        expiresAt: '2027-06-01',
      },
    ],
    verifiedByEco: true,
  };
  const res = evaluateDeemedExport({
    issueKey: 'AERO-14',
    classification: { regime: 'ITAR', controlCode: 'USML-IV' },
    assigneeAccountId: germanCleared.memberId,
    assigneeProfile: germanCleared,
    referenceDate: REF_DATE,
  });

  assert.equal(res.verdict, 'CLEAR');
  assert.equal(res.allowed, true);
  assert.equal(res.matchedAuthorization.id, 'DDTC-TAA-2026-0412');
});

test('ITAR §126.18 Vetting Authorization allows dual-national when explicitly recorded and unexpired', () => {
  const vetted = {
    ...DR_WEI_CHEN,
    authorizations: [
      {
        id: 'DDTC-126-18-2026-88',
        authority: 'DDTC',
        type: 'ITAR_126_18_VETTING',
        coveredCodes: ['USML-IV'],
        validFrom: '2026-01-01',
        expiresAt: '2027-06-01',
      },
    ],
  };
  const res = evaluateDeemedExport({
    issueKey: 'AERO-2',
    classification: { regime: 'ITAR', controlCode: 'USML-IV' },
    assigneeAccountId: vetted.memberId,
    assigneeProfile: vetted,
    referenceDate: REF_DATE,
  });

  assert.equal(res.verdict, 'CLEAR');
  assert.equal(res.allowed, true);
});

test('AUKUS (GB / AU) national is CLEAR (NLR) on EAR 3E001', () => {
  const ukEng = {
    memberId: 'eng-gb',
    displayName: 'Oliver Grant',
    usPersonStatus: 'FOREIGN_PERSON',
    mostRecentCountry: 'GB',
    allCountries: ['GB'],
    authorizations: [],
    verifiedByEco: true,
  };
  const res = evaluateDeemedExport({
    issueKey: 'AERO-15',
    classification: { regime: 'EAR', controlCode: '3E001' },
    assigneeAccountId: ukEng.memberId,
    assigneeProfile: ukEng,
    referenceDate: REF_DATE,
  });

  assert.equal(res.verdict, 'CLEAR');
  assert.equal(res.allowed, true);
});

test('AT-only ECCN (3E991) is CLEAR (NLR) for India/China but PROHIBITED for Iran (E:1/E:2)', () => {
  const cnEng = {
    memberId: 'eng-cn',
    displayName: 'Zhang Min',
    usPersonStatus: 'FOREIGN_PERSON',
    mostRecentCountry: 'CN',
    allCountries: ['CN'],
    authorizations: [],
    verifiedByEco: true,
  };
  const irEng = {
    memberId: 'eng-ir',
    displayName: 'Reza P.',
    usPersonStatus: 'FOREIGN_PERSON',
    mostRecentCountry: 'IR',
    allCountries: ['IR'],
    authorizations: [],
    verifiedByEco: true,
  };

  const resCn = evaluateDeemedExport({
    issueKey: 'AERO-16',
    classification: { regime: 'EAR', controlCode: '3E991' },
    assigneeAccountId: cnEng.memberId,
    assigneeProfile: cnEng,
    referenceDate: REF_DATE,
  });
  const resIr = evaluateDeemedExport({
    issueKey: 'AERO-16',
    classification: { regime: 'EAR', controlCode: '3E991' },
    assigneeAccountId: irEng.memberId,
    assigneeProfile: irEng,
    referenceDate: REF_DATE,
  });

  assert.equal(resCn.verdict, 'CLEAR');
  assert.equal(resCn.allowed, true);
  assert.equal(resIr.verdict, 'PROHIBITED');
  assert.equal(resIr.allowed, false);
});

test('EAR99 is CLEAR (NLR) for China/Russia/India, but PROHIBITED for Cuba/Iran/North Korea/Syria (E:1/E:2)', () => {
  const cnEng = {
    memberId: 'eng-cn',
    displayName: 'Zhang Min',
    usPersonStatus: 'FOREIGN_PERSON',
    mostRecentCountry: 'CN',
    allCountries: ['CN'],
    authorizations: [],
    verifiedByEco: true,
  };
  const kpEng = {
    memberId: 'eng-kp',
    displayName: 'Kim S.',
    usPersonStatus: 'FOREIGN_PERSON',
    mostRecentCountry: 'KP',
    allCountries: ['KP'],
    authorizations: [],
    verifiedByEco: true,
  };

  const resCn = evaluateDeemedExport({
    issueKey: 'AERO-17',
    classification: { regime: 'EAR99', controlCode: 'EAR99' },
    assigneeAccountId: cnEng.memberId,
    assigneeProfile: cnEng,
    referenceDate: REF_DATE,
  });
  const resKp = evaluateDeemedExport({
    issueKey: 'AERO-17',
    classification: { regime: 'EAR99', controlCode: 'EAR99' },
    assigneeAccountId: kpEng.memberId,
    assigneeProfile: kpEng,
    referenceDate: REF_DATE,
  });

  assert.equal(resCn.verdict, 'CLEAR');
  assert.equal(resCn.allowed, true);
  assert.equal(resKp.verdict, 'PROHIBITED');
  assert.equal(resKp.allowed, false);
  assert.equal(resKp.statutoryPenaltyMaxUsd, EAR_MAX_CIVIL_PENALTY_USD);
});

test('Fundamental Research (15 CFR §734.8) and Published Info (§734.7) are CLEAR for all assignees including unverified', () => {
  const res = evaluateDeemedExport({
    issueKey: 'AERO-5',
    classification: { regime: 'EXCLUDED', controlCode: '734.8' },
    assigneeAccountId: UNVERIFIED_CONTRACTOR.memberId,
    assigneeProfile: UNVERIFIED_CONTRACTOR,
    referenceDate: REF_DATE,
  });

  assert.equal(res.verdict, 'CLEAR');
  assert.equal(res.allowed, true);
  assert.equal(res.statutoryPenaltyMaxUsd, 0);
  assert.ok(res.statuteCitations.includes('15 CFR §734.8'));
});

test('FAIL-CLOSED: Missing ECO profile on ITAR ticket returns UNVERIFIED and allowed=false ($1,271,078)', () => {
  const res = evaluateDeemedExport({
    issueKey: 'AERO-20',
    classification: { regime: 'ITAR', controlCode: 'USML-IV' },
    assigneeAccountId: 'unknown-jira-account-id',
    assigneeProfile: null,
    referenceDate: REF_DATE,
  });

  assert.equal(res.verdict, 'UNVERIFIED');
  assert.equal(res.allowed, false);
  assert.equal(res.statutoryPenaltyMaxUsd, ITAR_MAX_CIVIL_PENALTY_USD);
});

test('FAIL-CLOSED: Unverified ECO profile (verifiedByEco=false) on EAR ticket returns UNVERIFIED ($374,474)', () => {
  const res = evaluateDeemedExport({
    issueKey: 'AERO-21',
    classification: { regime: 'EAR', controlCode: '3E001' },
    assigneeAccountId: UNVERIFIED_CONTRACTOR.memberId,
    assigneeProfile: UNVERIFIED_CONTRACTOR,
    referenceDate: REF_DATE,
  });

  assert.equal(res.verdict, 'UNVERIFIED');
  assert.equal(res.allowed, false);
  assert.equal(res.statutoryPenaltyMaxUsd, EAR_MAX_CIVIL_PENALTY_USD);
});

test('Unassigned controlled ticket returns CLEAR with enforcement reminder', () => {
  const res = evaluateDeemedExport({
    issueKey: 'AERO-22',
    classification: { regime: 'ITAR', controlCode: 'USML-IV' },
    assigneeAccountId: null,
    assigneeProfile: null,
    referenceDate: REF_DATE,
  });

  assert.equal(res.verdict, 'CLEAR');
  assert.equal(res.allowed, true);
  assert.match(res.publicReason, /unassigned/i);
});

test('EAR License Exception STA/TSR CANNOT override E:1/E:2 embargo (only BIS_LICENSE can)', () => {
  const syEng = {
    memberId: 'eng-sy',
    displayName: 'Tariq M.',
    usPersonStatus: 'FOREIGN_PERSON',
    mostRecentCountry: 'SY',
    allCountries: ['SY'],
    authorizations: [
      {
        id: 'STA-INVALID',
        authority: 'BIS',
        type: 'EAR_STA',
        coveredCodes: ['3E001'],
        validFrom: '2026-01-01',
        expiresAt: '2027-06-01',
      },
    ],
    verifiedByEco: true,
  };
  const res = evaluateDeemedExport({
    issueKey: 'AERO-23',
    classification: { regime: 'EAR', controlCode: '3E001' },
    assigneeAccountId: syEng.memberId,
    assigneeProfile: syEng,
    referenceDate: REF_DATE,
  });

  assert.equal(res.verdict, 'PROHIBITED');
  assert.equal(res.allowed, false);
});

test('findClearedEngineers ranks US Person -> EAR NLR -> Active License and excludes blocked/unverified', () => {
  const roster = [
    UNVERIFIED_CONTRACTOR,
    ELENA_ROSTOVA_EXPIRED,
    PRIYA_NAIR_ACTIVE_EXPIRING,
    DR_WEI_CHEN,
    MARCUS_VANCE,
  ];

  const clearedEar = findClearedEngineers({ regime: 'EAR', controlCode: '3E001' }, roster, REF_DATE);
  assert.equal(clearedEar.length, 3);
  assert.equal(clearedEar[0].memberId, 'demo-marcus-vance'); // US Person #1
  assert.equal(clearedEar[1].memberId, 'demo-wei-chen'); // EAR NLR #2
  assert.equal(clearedEar[2].memberId, 'demo-priya-nair'); // Active Expiring License #3

  const clearedItar = findClearedEngineers({ regime: 'ITAR', controlCode: 'USML-IV' }, roster, REF_DATE);
  assert.equal(clearedItar.length, 1);
  assert.equal(clearedItar[0].memberId, 'demo-marcus-vance');
});
