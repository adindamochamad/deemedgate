/**
 * Verified U.S. eCFR Export Control Datasets (Zero external dependencies)
 * - EAR Deemed Export: 15 CFR §734.13(b), Part 738 Supp. No. 1 (Commerce Country Chart),
 *   Part 740 Supp. No. 1 (Country Groups), 15 CFR §6.3(c)(6) (Civil Penalties)
 * - ITAR Deemed Export: 22 CFR §120.50(b), §120.62, §126.1 (Proscribed Countries),
 *   Part 121 (USML), 22 CFR §127.10 (Civil Penalties)
 * - Anti-Discrimination Separation: 8 U.S.C. §1324b(a)(3)
 */

export const EAR_MAX_CIVIL_PENALTY_USD = 374474;
export const ITAR_MAX_CIVIL_PENALTY_USD = 1271078;
export const LICENSE_EXPIRY_WARNING_DAYS = 30;

export const REGIME_STRICTNESS = Object.freeze({
  ITAR: 100,
  EAR: 80,
  EAR99: 40,
  EXCLUDED: 20,
  UNCONTROLLED: 0,
});

export const US_PERSON_STATUSES = Object.freeze([
  'US_CITIZEN',
  'US_LPR_GREEN_CARD',
  'US_PROTECTED_PERSON',
]);

export const ALL_PERSON_STATUSES = Object.freeze([
  ...US_PERSON_STATUSES,
  'FOREIGN_PERSON',
]);

export const VALID_AUTH_TYPES = Object.freeze({
  BIS: Object.freeze(['BIS_LICENSE', 'EAR_TSR', 'EAR_STA']),
  DDTC: Object.freeze(['DDTC_TAA', 'DDTC_DSP5', 'ITAR_126_18_VETTING']),
});

/**
 * Curated 42-country verified dataset combining:
 * - BIS Commerce Country Chart (15 CFR Part 738 Supp. No. 1)
 * - BIS Country Groups (15 CFR Part 740 Supp. No. 1)
 * - ITAR Proscribed Countries (22 CFR §126.1)
 */
export const COUNTRIES = Object.freeze({
  US: Object.freeze({
    code: 'US',
    name: 'United States',
    countryGroups: ['US'],
    bisChart: { NS1: false, NS2: false, MT1: false, NP1: false, RS1: false, AT1: false, CC1: false },
    embargoedE1E2: false,
    itar126_1: false,
  }),
  CA: Object.freeze({
    code: 'CA',
    name: 'Canada',
    countryGroups: ['A:1', 'A:5', 'A:6'],
    // Canada has NO X in NS1, NS2, MT1, NP1, RS1, AT1, CC1 on the BIS Country Chart
    bisChart: { NS1: false, NS2: false, MT1: false, NP1: false, RS1: false, AT1: false, CC1: false },
    embargoedE1E2: false,
    itar126_1: false,
  }),
  AU: Object.freeze({
    code: 'AU',
    name: 'Australia',
    countryGroups: ['A:1', 'A:5', 'A:6'],
    // AUKUS BIS IFR (89 FR 28594) aligned AU with CA for NS1, RS1, MT1
    bisChart: { NS1: false, NS2: false, MT1: false, NP1: false, RS1: false, AT1: false, CC1: false },
    embargoedE1E2: false,
    itar126_1: false,
  }),
  GB: Object.freeze({
    code: 'GB',
    name: 'United Kingdom',
    countryGroups: ['A:1', 'A:5', 'A:6'],
    // AUKUS BIS IFR (89 FR 28594) aligned GB with CA for NS1, RS1, MT1
    bisChart: { NS1: false, NS2: false, MT1: false, NP1: false, RS1: false, AT1: false, CC1: false },
    embargoedE1E2: false,
    itar126_1: false,
  }),
  DE: Object.freeze({
    code: 'DE',
    name: 'Germany',
    countryGroups: ['A:1', 'A:5', 'A:6'],
    bisChart: { NS1: true, NS2: false, MT1: true, NP1: false, RS1: true, AT1: false, CC1: false },
    embargoedE1E2: false,
    itar126_1: false,
  }),
  FR: Object.freeze({
    code: 'FR',
    name: 'France',
    countryGroups: ['A:1', 'A:5', 'A:6'],
    bisChart: { NS1: true, NS2: false, MT1: true, NP1: false, RS1: true, AT1: false, CC1: false },
    embargoedE1E2: false,
    itar126_1: false,
  }),
  NL: Object.freeze({
    code: 'NL',
    name: 'Netherlands',
    countryGroups: ['A:1', 'A:5', 'A:6'],
    bisChart: { NS1: true, NS2: false, MT1: true, NP1: false, RS1: true, AT1: false, CC1: false },
    embargoedE1E2: false,
    itar126_1: false,
  }),
  JP: Object.freeze({
    code: 'JP',
    name: 'Japan',
    countryGroups: ['A:1', 'A:5', 'A:6'],
    bisChart: { NS1: true, NS2: false, MT1: true, NP1: false, RS1: true, AT1: false, CC1: false },
    embargoedE1E2: false,
    itar126_1: false,
  }),
  KR: Object.freeze({
    code: 'KR',
    name: 'South Korea',
    countryGroups: ['A:1', 'A:5', 'A:6'],
    bisChart: { NS1: true, NS2: false, MT1: true, NP1: false, RS1: true, AT1: false, CC1: true },
    embargoedE1E2: false,
    itar126_1: false,
  }),
  IT: Object.freeze({
    code: 'IT',
    name: 'Italy',
    countryGroups: ['A:1', 'A:5', 'A:6'],
    bisChart: { NS1: true, NS2: false, MT1: true, NP1: false, RS1: true, AT1: false, CC1: false },
    embargoedE1E2: false,
    itar126_1: false,
  }),
  SE: Object.freeze({
    code: 'SE',
    name: 'Sweden',
    countryGroups: ['A:1', 'A:5', 'A:6'],
    bisChart: { NS1: true, NS2: false, MT1: true, NP1: false, RS1: true, AT1: false, CC1: false },
    embargoedE1E2: false,
    itar126_1: false,
  }),
  CH: Object.freeze({
    code: 'CH',
    name: 'Switzerland',
    countryGroups: ['A:1', 'A:5', 'A:6'],
    bisChart: { NS1: true, NS2: false, MT1: true, NP1: false, RS1: true, AT1: false, CC1: true },
    embargoedE1E2: false,
    itar126_1: false,
  }),
  NO: Object.freeze({
    code: 'NO',
    name: 'Norway',
    countryGroups: ['A:1', 'A:5', 'A:6'],
    bisChart: { NS1: true, NS2: false, MT1: true, NP1: false, RS1: true, AT1: false, CC1: false },
    embargoedE1E2: false,
    itar126_1: false,
  }),
  FI: Object.freeze({
    code: 'FI',
    name: 'Finland',
    countryGroups: ['A:1', 'A:5', 'A:6'],
    bisChart: { NS1: true, NS2: false, MT1: true, NP1: false, RS1: true, AT1: false, CC1: false },
    embargoedE1E2: false,
    itar126_1: false,
  }),
  BE: Object.freeze({
    code: 'BE',
    name: 'Belgium',
    countryGroups: ['A:1', 'A:5', 'A:6'],
    bisChart: { NS1: true, NS2: false, MT1: true, NP1: false, RS1: true, AT1: false, CC1: false },
    embargoedE1E2: false,
    itar126_1: false,
  }),
  ES: Object.freeze({
    code: 'ES',
    name: 'Spain',
    countryGroups: ['A:1', 'A:5', 'A:6'],
    bisChart: { NS1: true, NS2: false, MT1: true, NP1: false, RS1: true, AT1: false, CC1: false },
    embargoedE1E2: false,
    itar126_1: false,
  }),
  PL: Object.freeze({
    code: 'PL',
    name: 'Poland',
    countryGroups: ['A:1', 'A:5', 'A:6'],
    bisChart: { NS1: true, NS2: false, MT1: true, NP1: false, RS1: true, AT1: false, CC1: false },
    embargoedE1E2: false,
    itar126_1: false,
  }),
  NZ: Object.freeze({
    code: 'NZ',
    name: 'New Zealand',
    countryGroups: ['A:1', 'A:5', 'A:6'],
    bisChart: { NS1: true, NS2: false, MT1: true, NP1: false, RS1: true, AT1: false, CC1: false },
    embargoedE1E2: false,
    itar126_1: false,
  }),
  IE: Object.freeze({
    code: 'IE',
    name: 'Ireland',
    countryGroups: ['A:1', 'A:5', 'A:6'],
    bisChart: { NS1: true, NS2: false, MT1: true, NP1: false, RS1: true, AT1: false, CC1: true },
    embargoedE1E2: false,
    itar126_1: false,
  }),
  TW: Object.freeze({
    code: 'TW',
    name: 'Taiwan',
    countryGroups: ['A:6', 'B'],
    bisChart: { NS1: true, NS2: true, MT1: true, NP1: true, RS1: true, AT1: false, CC1: true },
    embargoedE1E2: false,
    itar126_1: false,
  }),
  IN: Object.freeze({
    code: 'IN',
    name: 'India',
    countryGroups: ['A:5', 'A:6', 'B'],
    bisChart: { NS1: true, NS2: true, MT1: true, NP1: true, RS1: true, AT1: false, CC1: true },
    embargoedE1E2: false,
    itar126_1: false,
  }),
  SG: Object.freeze({
    code: 'SG',
    name: 'Singapore',
    countryGroups: ['B'],
    bisChart: { NS1: true, NS2: true, MT1: true, NP1: true, RS1: true, AT1: false, CC1: true },
    embargoedE1E2: false,
    itar126_1: false,
  }),
  IL: Object.freeze({
    code: 'IL',
    name: 'Israel',
    countryGroups: ['A:6', 'B', 'D:3', 'D:4'],
    bisChart: { NS1: true, NS2: true, MT1: true, NP1: true, RS1: true, AT1: false, CC1: true },
    embargoedE1E2: false,
    itar126_1: false,
  }),
  BR: Object.freeze({
    code: 'BR',
    name: 'Brazil',
    countryGroups: ['B'],
    bisChart: { NS1: true, NS2: true, MT1: true, NP1: false, RS1: true, AT1: false, CC1: true },
    embargoedE1E2: false,
    itar126_1: false,
  }),
  MX: Object.freeze({
    code: 'MX',
    name: 'Mexico',
    countryGroups: ['A:1', 'B'],
    bisChart: { NS1: true, NS2: false, MT1: true, NP1: false, RS1: true, AT1: false, CC1: true },
    embargoedE1E2: false,
    itar126_1: false,
  }),
  TR: Object.freeze({
    code: 'TR',
    name: 'Turkey',
    countryGroups: ['A:1', 'B'],
    bisChart: { NS1: true, NS2: false, MT1: true, NP1: false, RS1: true, AT1: false, CC1: false },
    embargoedE1E2: false,
    itar126_1: false,
  }),
  UA: Object.freeze({
    code: 'UA',
    name: 'Ukraine',
    countryGroups: ['A:1', 'B'],
    bisChart: { NS1: true, NS2: false, MT1: true, NP1: false, RS1: true, AT1: false, CC1: true },
    embargoedE1E2: false,
    itar126_1: false,
  }),
  AE: Object.freeze({
    code: 'AE',
    name: 'United Arab Emirates',
    countryGroups: ['B', 'D:3', 'D:4'],
    bisChart: { NS1: true, NS2: true, MT1: true, NP1: true, RS1: true, AT1: false, CC1: true },
    embargoedE1E2: false,
    itar126_1: false,
  }),
  SA: Object.freeze({
    code: 'SA',
    name: 'Saudi Arabia',
    countryGroups: ['B', 'D:3', 'D:4'],
    bisChart: { NS1: true, NS2: true, MT1: true, NP1: true, RS1: true, AT1: false, CC1: true },
    embargoedE1E2: false,
    itar126_1: false,
  }),
  VN: Object.freeze({
    code: 'VN',
    name: 'Vietnam',
    countryGroups: ['B', 'D:1', 'D:3', 'D:4'],
    bisChart: { NS1: true, NS2: true, MT1: true, NP1: true, RS1: true, AT1: false, CC1: true },
    embargoedE1E2: false,
    itar126_1: false,
  }),
  MY: Object.freeze({
    code: 'MY',
    name: 'Malaysia',
    countryGroups: ['B'],
    bisChart: { NS1: true, NS2: true, MT1: true, NP1: true, RS1: true, AT1: false, CC1: true },
    embargoedE1E2: false,
    itar126_1: false,
  }),
  ID: Object.freeze({
    code: 'ID',
    name: 'Indonesia',
    countryGroups: ['B'],
    bisChart: { NS1: true, NS2: true, MT1: true, NP1: true, RS1: true, AT1: false, CC1: true },
    embargoedE1E2: false,
    itar126_1: false,
  }),
  // --- ITAR 22 CFR §126.1 Proscribed & BIS D:5 / E:1 / E:2 Countries ---
  CN: Object.freeze({
    code: 'CN',
    name: 'China (PRC)',
    countryGroups: ['D:1', 'D:3', 'D:4', 'D:5'],
    bisChart: { NS1: true, NS2: true, MT1: true, NP1: true, RS1: true, AT1: false, CC1: true },
    embargoedE1E2: false,
    itar126_1: true,
  }),
  RU: Object.freeze({
    code: 'RU',
    name: 'Russia',
    countryGroups: ['D:1', 'D:3', 'D:4', 'D:5'],
    bisChart: { NS1: true, NS2: true, MT1: true, NP1: true, RS1: true, AT1: false, CC1: true },
    embargoedE1E2: false,
    itar126_1: true,
  }),
  BY: Object.freeze({
    code: 'BY',
    name: 'Belarus',
    countryGroups: ['D:1', 'D:3', 'D:4', 'D:5'],
    bisChart: { NS1: true, NS2: true, MT1: true, NP1: true, RS1: true, AT1: false, CC1: true },
    embargoedE1E2: false,
    itar126_1: true,
  }),
  IR: Object.freeze({
    code: 'IR',
    name: 'Iran',
    countryGroups: ['D:3', 'D:4', 'D:5', 'E:1', 'E:2'],
    bisChart: { NS1: true, NS2: true, MT1: true, NP1: true, RS1: true, AT1: true, CC1: true },
    embargoedE1E2: true,
    itar126_1: true,
  }),
  KP: Object.freeze({
    code: 'KP',
    name: 'North Korea (DPRK)',
    countryGroups: ['D:1', 'D:3', 'D:4', 'D:5', 'E:1', 'E:2'],
    bisChart: { NS1: true, NS2: true, MT1: true, NP1: true, RS1: true, AT1: true, CC1: true },
    embargoedE1E2: true,
    itar126_1: true,
  }),
  CU: Object.freeze({
    code: 'CU',
    name: 'Cuba',
    countryGroups: ['D:5', 'E:1', 'E:2'],
    bisChart: { NS1: true, NS2: true, MT1: true, NP1: true, RS1: true, AT1: true, CC1: true },
    embargoedE1E2: true,
    itar126_1: true,
  }),
  SY: Object.freeze({
    code: 'SY',
    name: 'Syria',
    countryGroups: ['D:3', 'D:4', 'D:5', 'E:1'],
    bisChart: { NS1: true, NS2: true, MT1: true, NP1: true, RS1: true, AT1: true, CC1: true },
    embargoedE1E2: true,
    itar126_1: true,
  }),
  VE: Object.freeze({
    code: 'VE',
    name: 'Venezuela',
    countryGroups: ['D:1', 'D:3', 'D:4', 'D:5'],
    bisChart: { NS1: true, NS2: true, MT1: true, NP1: true, RS1: true, AT1: false, CC1: true },
    embargoedE1E2: false,
    itar126_1: true,
  }),
  AF: Object.freeze({
    code: 'AF',
    name: 'Afghanistan',
    countryGroups: ['D:5'],
    bisChart: { NS1: true, NS2: true, MT1: true, NP1: true, RS1: true, AT1: false, CC1: true },
    embargoedE1E2: false,
    itar126_1: true,
  }),
  MM: Object.freeze({
    code: 'MM',
    name: 'Burma (Myanmar)',
    countryGroups: ['D:1', 'D:3', 'D:4', 'D:5'],
    bisChart: { NS1: true, NS2: true, MT1: true, NP1: true, RS1: true, AT1: false, CC1: true },
    embargoedE1E2: false,
    itar126_1: true,
  }),
  SD: Object.freeze({
    code: 'SD',
    name: 'Sudan',
    countryGroups: ['D:5'],
    bisChart: { NS1: true, NS2: true, MT1: true, NP1: true, RS1: true, AT1: false, CC1: true },
    embargoedE1E2: false,
    itar126_1: true,
  }),
  ZW: Object.freeze({
    code: 'ZW',
    name: 'Zimbabwe',
    countryGroups: ['D:5'],
    bisChart: { NS1: true, NS2: true, MT1: true, NP1: true, RS1: true, AT1: false, CC1: true },
    embargoedE1E2: false,
    itar126_1: true,
  }),
  NI: Object.freeze({
    code: 'NI',
    name: 'Nicaragua',
    countryGroups: ['D:1', 'D:5'],
    bisChart: { NS1: true, NS2: true, MT1: true, NP1: true, RS1: true, AT1: false, CC1: true },
    embargoedE1E2: false,
    itar126_1: true,
  }),
  KH: Object.freeze({
    code: 'KH',
    name: 'Cambodia',
    countryGroups: ['D:1', 'D:5'],
    bisChart: { NS1: true, NS2: true, MT1: true, NP1: true, RS1: true, AT1: false, CC1: true },
    embargoedE1E2: false,
    itar126_1: true,
  }),
});

export const ITAR_126_1_PROSCRIBED = Object.freeze(
  Object.values(COUNTRIES)
    .filter((c) => c.itar126_1)
    .map((c) => c.code),
);

export const EAR_EMBARGOED_E1_E2 = Object.freeze(
  Object.values(COUNTRIES)
    .filter((c) => c.embargoedE1E2)
    .map((c) => c.code),
);

/**
 * Curated 20 real high-tech export control codes across EAR (CCL), ITAR (USML),
 * EAR99, and statutory exclusions (§734.7 / §734.8).
 */
export const CONTROL_CODES = Object.freeze({
  // --- EAR Controlled ECCNs (15 CFR Part 774 Supp. No. 1) ---
  '3E001': Object.freeze({
    code: '3E001',
    regime: 'EAR',
    title: 'Semiconductor Process & Lithography Technology (<=3nm)',
    reasonForControl: ['NS1', 'AT1'],
    statute: '15 CFR Part 774 Supp. No. 1 (ECCN 3E001)',
  }),
  '3E002': Object.freeze({
    code: '3E002',
    regime: 'EAR',
    title: 'Microprocessor Microcircuit & GAAFET Design Technology',
    reasonForControl: ['NS1', 'AT1'],
    statute: '15 CFR Part 774 Supp. No. 1 (ECCN 3E002)',
  }),
  '4E001': Object.freeze({
    code: '4E001',
    regime: 'EAR',
    title: 'High-Performance Compute & AI Accelerator Technology',
    reasonForControl: ['NS1', 'MT1', 'CC1', 'AT1'],
    statute: '15 CFR Part 774 Supp. No. 1 (ECCN 4E001)',
  }),
  '5E002': Object.freeze({
    code: '5E002',
    regime: 'EAR',
    title: 'Information Security & Cryptographic Technology',
    reasonForControl: ['NS1', 'AT1'],
    statute: '15 CFR Part 774 Supp. No. 1 (ECCN 5E002)',
  }),
  '6E001': Object.freeze({
    code: '6E001',
    regime: 'EAR',
    title: 'Optical Sensors, LiDAR & Focal Plane Array Technology',
    reasonForControl: ['NS1', 'MT1', 'RS1', 'AT1'],
    statute: '15 CFR Part 774 Supp. No. 1 (ECCN 6E001)',
  }),
  '7E001': Object.freeze({
    code: '7E001',
    regime: 'EAR',
    title: 'Inertial Navigation & Avionics Development Technology',
    reasonForControl: ['NS1', 'MT1', 'AT1'],
    statute: '15 CFR Part 774 Supp. No. 1 (ECCN 7E001)',
  }),
  '9E003': Object.freeze({
    code: '9E003',
    regime: 'EAR',
    title: 'Gas Turbine Aero-Engine & Propulsion Technology',
    reasonForControl: ['NS1', 'AT1'],
    statute: '15 CFR Part 774 Supp. No. 1 (ECCN 9E003)',
  }),
  '9E515': Object.freeze({
    code: '9E515',
    regime: 'EAR',
    title: 'Commercial Spacecraft & Satellite Technology (500-Series)',
    reasonForControl: ['NS1', 'RS1', 'AT1'],
    statute: '15 CFR Part 774 Supp. No. 1 (ECCN 9E515)',
  }),
  '2E003': Object.freeze({
    code: '2E003',
    regime: 'EAR',
    title: 'Precision Materials Processing & CNC Technology',
    reasonForControl: ['NS1', 'NP1', 'AT1'],
    statute: '15 CFR Part 774 Supp. No. 1 (ECCN 2E003)',
  }),
  '3E991': Object.freeze({
    code: '3E991',
    regime: 'EAR',
    title: 'Legacy Semiconductor Equipment Technology (AT-Only)',
    reasonForControl: ['AT1'],
    statute: '15 CFR Part 774 Supp. No. 1 (ECCN 3E991)',
  }),
  '5E991': Object.freeze({
    code: '5E991',
    regime: 'EAR',
    title: 'Commercial Telecommunications Technology (AT-Only)',
    reasonForControl: ['AT1'],
    statute: '15 CFR Part 774 Supp. No. 1 (ECCN 5E991)',
  }),

  // --- ITAR USML Categories (22 CFR Part 121) ---
  'USML-IV': Object.freeze({
    code: 'USML-IV',
    regime: 'ITAR',
    title: 'Launch Vehicles, Guided Missiles, Rockets & Propulsion Tech Data (Cat IV(i))',
    reasonForControl: ['ITAR_USML'],
    statute: '22 CFR §121.1 Category IV(i)',
  }),
  'USML-VIII': Object.freeze({
    code: 'USML-VIII',
    regime: 'ITAR',
    title: 'Military Aircraft & Autonomous UAV Technical Data (Cat VIII(i))',
    reasonForControl: ['ITAR_USML'],
    statute: '22 CFR §121.1 Category VIII(i)',
  }),
  'USML-XI': Object.freeze({
    code: 'USML-XI',
    regime: 'ITAR',
    title: 'Military Electronics, Radar & EW Technical Data (Cat XI(d))',
    reasonForControl: ['ITAR_USML'],
    statute: '22 CFR §121.1 Category XI(d)',
  }),
  'USML-XII': Object.freeze({
    code: 'USML-XII',
    regime: 'ITAR',
    title: 'Fire Control, Guidance & Night-Vision Technical Data (Cat XII(f))',
    reasonForControl: ['ITAR_USML'],
    statute: '22 CFR §121.1 Category XII(f)',
  }),
  'USML-XV': Object.freeze({
    code: 'USML-XV',
    regime: 'ITAR',
    title: 'Defense Spacecraft & Satellite Technical Data (Cat XV(f))',
    reasonForControl: ['ITAR_USML'],
    statute: '22 CFR §121.1 Category XV(f)',
  }),
  'USML-XIX': Object.freeze({
    code: 'USML-XIX',
    regime: 'ITAR',
    title: 'Defense Gas Turbine Engines & Propulsion Tech Data (Cat XIX(g))',
    reasonForControl: ['ITAR_USML'],
    statute: '22 CFR §121.1 Category XIX(g)',
  }),

  // --- EAR99 & Statutory Exclusions ---
  EAR99: Object.freeze({
    code: 'EAR99',
    regime: 'EAR99',
    title: 'Subject to EAR — Not Listed on Commerce Control List',
    reasonForControl: [],
    statute: '15 CFR §734.3 / Part 746',
  }),
  '734.7': Object.freeze({
    code: '734.7',
    regime: 'EXCLUDED',
    title: 'Published Information (Publicly Available — Excluded from EAR)',
    reasonForControl: [],
    statute: '15 CFR §734.7',
  }),
  '734.8': Object.freeze({
    code: '734.8',
    regime: 'EXCLUDED',
    title: 'Fundamental Research (Accredited Institution — Excluded from EAR)',
    reasonForControl: [],
    statute: '15 CFR §734.8',
  }),
  UNCONTROLLED: Object.freeze({
    code: 'UNCONTROLLED',
    regime: 'UNCONTROLLED',
    title: 'Uncontrolled / Non-Technical Administrative Work Item',
    reasonForControl: [],
    statute: 'N/A',
  }),
});

/**
 * Look up a country record by ISO-2 code (case-insensitive).
 */
export function getCountry(code) {
  if (!code || typeof code !== 'string') return null;
  return COUNTRIES[code.trim().toUpperCase()] ?? null;
}

/**
 * Look up a control code entry (case-insensitive).
 */
export function getControlCode(code) {
  if (!code || typeof code !== 'string') return null;
  const normalized = code.trim().toUpperCase();
  return CONTROL_CODES[normalized] ?? null;
}

/**
 * Returns the maximum statutory civil penalty (USD) for a given regime.
 */
export function getMaxPenaltyForRegime(regime) {
  if (regime === 'ITAR') return ITAR_MAX_CIVIL_PENALTY_USD;
  if (regime === 'EAR' || regime === 'EAR99') return EAR_MAX_CIVIL_PENALTY_USD;
  return 0;
}
