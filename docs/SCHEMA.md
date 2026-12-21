# DeemedGate — Technical Architecture & Data Schema

> **Zero External Egress (`Runs on Atlassian`)** · **Node.js 24 (`arm64`)** · **Custom UI (React + Vite)** · **`@forge/kvs` (App Storage + Secret Store)** · **`jira:workflowValidator`** · **`rovo:mcp` + `action`** · **Teamwork Graph (`requestTeamworkGraph`)**

---

## 1. Repository Structure

```text
/Users/mac/Development/deemedgate/
├── manifest.yml                      # Forge app manifest (all 5 modules + scopes)
├── package.json                      # Root Forge backend & test scripts
├── SKILL.md                          # Agent Skill for Rovo / Cursor / Claude MCP clients
├── README.md                         # Setup, architecture, legal citations, demo guide
├── docs/
│   ├── PRD.md                        # Product Requirements Document
│   ├── SCHEMA.md                     # This file (architecture + data & engine schemas)
│   └── STRATEGY.md                   # Codegeist 2026 winning strategy & 72h build plan
├── src/
│   ├── index.js                      # Forge resolver entry + workflow validator + trigger + MCP exports
│   ├── resolvers/
│   │   ├── issuePanel.js             # Issue panel evaluation, what-if, reassign, classify, receipt
│   │   ├── projectPage.js            # Control Tower metrics, exposure matrix, roster, licenses, audit
│   │   └── demoSeeder.js             # 1-Click Load Demo Program (Jira issues + roster + links)
│   ├── handlers/
│   │   ├── workflowValidator.js      # jira:workflowValidator handler ({ result, errorMessage })
│   │   ├── issueUpdatedTrigger.js    # avi:jira:updated:issue auto-label & cache sync
│   │   └── mcpActions.js             # rovo:mcp action handlers (4 deterministic read-only tools)
│   ├── storage/
│   │   └── store.js                  # @forge/kvs wrapper (namespaced keys, secret roster, audit ring)
│   ├── jira/
│   │   ├── jiraClient.js             # Jira REST API v3 wrapper (asApp / asUser, links, labels, reassign)
│   │   └── graphResolver.js          # Teamwork Graph + Jira REST fallback for inherited classification
│   └── core/                         # 100% pure, zero-dependency deterministic compliance engine
│       ├── regulations.js            # Verified eCFR datasets: Countries, BIS Chart, §126.1, ECCNs, USML
│       ├── engine.js                 # Core EAR vs ITAR evaluator, inheritance resolver, cleared matcher
│       ├── redaction.js              # 8 U.S.C. §1324b privacy redactor (ECO vs Engineer payload)
│       └── audit.js                  # Canonical SHA-256 tamper-evident audit receipt builder
├── static/
│   └── deemedgate/                   # Custom UI (React + Vite, single bundle for issuePanel & projectPage)
│       ├── package.json
│       ├── vite.config.js
│       ├── index.html
│       ├── public/
│       │   └── deemedgate-icon.svg
│       └── src/
│           ├── main.jsx
│           ├── App.jsx               # Routes by Forge view context (issuePanel vs projectPage)
│           ├── components/
│           │   ├── IssuePanelView.jsx
│           │   ├── ProjectTowerView.jsx
│           │   ├── RosterManager.jsx
│           │   ├── WhatIfSimulator.jsx
│           │   ├── InheritanceGraph.jsx
│           │   └── AuditLogTable.jsx
│           └── styles/
│               └── theme.css         # Crisp Atlassian Design System tokens + aviation/compliance precision
└── test/
    ├── engine.test.mjs               # Golden legal test suite (EAR vs ITAR dual-national, §126.1, licenses)
    ├── inheritance.test.mjs          # Transitive Epic/link/Confluence classification inheritance tests
    ├── redaction.test.mjs            # 8 U.S.C. §1324b privacy masking verification
    └── validator.test.mjs            # Workflow validator allow/block & fail-closed tests
```

---

## 2. Forge `manifest.yml` Blueprint

```yaml
modules:
  jira:issuePanel:
    - key: deemedgate-issue-panel
      resource: main
      resolver:
        function: resolver
      viewportSize: large
      title: DeemedGate Export Control
      icon: resource:main;deemedgate-icon.svg

  jira:projectPage:
    - key: deemedgate-control-tower
      resource: main
      resolver:
        function: resolver
      title: Export Control Tower
      icon: resource:main;deemedgate-icon.svg

  jira:workflowValidator:
    - key: deemedgate-transition-validator
      name: DeemedGate EAR/ITAR Clearance Validator
      description: Blocks transitions on export-controlled work items when the assignee lacks valid EAR/ITAR deemed export clearance.
      function: workflow-validator-fn
      projectTypes:
        - company-managed
        - team-managed

  trigger:
    - key: deemedgate-issue-updated
      function: issue-updated-fn
      events:
        - avi:jira:updated:issue

  rovo:mcp:
    - key: deemedgate-mcp
      name: DeemedGate Export Control
      tools:
        - check-deemed-export
        - find-cleared-engineers
        - audit-project-exposure
        - explain-regime-rule

  action:
    - key: check-deemed-export
      name: Check Deemed Export Clearance
      function: mcp-check-issue-fn
      actionVerb: GET
      description: >
        Deterministically evaluates a Jira work item (including inherited parent Epic
        and linked spec classifications) against US EAR (15 CFR 734.13) and ITAR
        (22 CFR 120.50) deemed export rules. Returns clearance verdict, CFR citations,
        and statutory penalty exposure without leaking raw citizenship PII.
      inputs:
        issueKey:
          title: Issue Key
          type: string
          required: true
          description: Jira issue key to evaluate (e.g., AERO-12)
        candidateAccountId:
          title: Candidate Assignee Account ID
          type: string
          required: false
          description: Optional Atlassian accountId to simulate before assigning

    - key: find-cleared-engineers
      name: Find Cleared Engineers
      function: mcp-find-cleared-fn
      actionVerb: GET
      description: >
        Lists engineers from the Export Control Officer roster who are legally cleared
        (US Person, NLR, or active BIS/DDTC license) to work on the specified Jira issue.
      inputs:
        issueKey:
          title: Issue Key
          type: string
          required: true
          description: Jira issue key requiring a cleared assignee or reviewer

    - key: audit-project-exposure
      name: Audit Project Deemed Export Exposure
      function: mcp-audit-project-fn
      actionVerb: GET
      description: >
        Audits all classified work items in a Jira project for unauthorized deemed export
        assignments, inherited control contamination, and expiring BIS/DDTC licenses.
      inputs:
        projectKey:
          title: Project Key
          type: string
          required: true
          description: Jira project key to audit (e.g., AERO)

    - key: explain-regime-rule
      name: Explain EAR vs ITAR Dual-National Rule
      function: mcp-explain-rule-fn
      actionVerb: GET
      description: >
        Deterministically evaluates how EAR (15 CFR 734.13 most-recent nationality)
        and ITAR (22 CFR 120.50 all current and prior nationalities) apply to a
        given control code (ECCN or USML category) and nationality profile.
      inputs:
        controlCode:
          title: Control Code
          type: string
          required: true
          description: ECCN (e.g., 3E001, 5E002) or USML category (e.g., USML-IV, USML-VIII, USML-XV)
        mostRecentCountry:
          title: Most Recent Citizenship/PR ISO-2 Code
          type: string
          required: true
          description: ISO-3166-1 alpha-2 country code (e.g., CA, IN, CN, DE)
        priorCountriesCsv:
          title: Prior Citizenships CSV
          type: string
          required: false
          description: Optional comma-separated prior citizenship ISO-2 codes (e.g., CN,RU)

  function:
    - key: resolver
      handler: index.handler
    - key: workflow-validator-fn
      handler: index.validateTransition
    - key: issue-updated-fn
      handler: index.onIssueUpdated
    - key: mcp-check-issue-fn
      handler: index.mcpCheckDeemedExport
    - key: mcp-find-cleared-fn
      handler: index.mcpFindClearedEngineers
    - key: mcp-audit-project-fn
      handler: index.mcpAuditProjectExposure
    - key: mcp-explain-rule-fn
      handler: index.mcpExplainRegimeRule

resources:
  - key: main
    path: static/deemedgate/build

permissions:
  scopes:
    - storage:app
    - read:jira-work
    - write:jira-work
    - read:jira-user
    - read:chat:rovo
    - read:graph:issue:jira
    - read:graph:issue-remote-link:jira
    - read:graph:project:jira
    - read:graph:user:atlassian
    - read:graph:page:confluence
  content:
    styles:
      - unsafe-inline

app:
  runtime:
    name: nodejs24.x
    memoryMB: 256
    architecture: arm64
  rovo:
    tag: deemedgt
    description: Deterministic EAR/ITAR deemed-export gate for Jira and AI agents
    keywords:
      - deemed-export
      - ear
      - itar
      - jira
      - mcp
```

> **Note on `permissions.external`:** Intentionally **EMPTY**. Zero outbound fetch domains = qualifies for Atlassian's **Runs on Atlassian** trust signal AND satisfies ITAR/EAR zero-external-egress requirements.

---

## 3. `@forge/kvs` Storage Schema

All data lives strictly inside tenant-isolated Forge App Storage (`@forge/kvs`). Sensitive personnel nationality records are stored using `kvs.setSecret` / `kvs.getSecret` (encrypted at rest).

### Key Namespace Map

| Key Pattern | Storage API | Purpose |
|---|---|---|
| `config:eco-admins` | `kvs.get / set` | List of Atlassian `accountId`s with Export Control Officer (ECO) privileges + org policy flags |
| `roster:index` | `kvs.get / set` | Index of roster member keys (`accountId` or synthetic demo ID, displayName, role, updatedAt — NO nationality PII) |
| `roster:secret:{memberId}` | `kvs.getSecret / setSecret` | Encrypted `ClearanceProfile` (US Person status, nationalities, active BIS/DDTC licenses) |
| `classification:issue:{issueKey}` | `kvs.get / set` | Explicit `ControlClassification` assigned to a Jira work item |
| `classification:page:{pageId}` | `kvs.get / set` | Explicit `ControlClassification` assigned to a linked Confluence TCP spec page |
| `effective:issue:{issueKey}` | `kvs.get / set` | Cached `EffectiveEvaluation` (direct + Teamwork Graph / link inherited control) used for fast `jira:workflowValidator` enforcement |
| `audit:{projectKey}:{timestampMs}:{shortId}` | `kvs.get / set` + `kvs.query().where('key', WhereConditions.beginsWith(...))` | Immutable SHA-256 tamper-evident `AuditReceipt` records |
| `demo:state:{projectKey}` | `kvs.get / set` | Tracks seeded demo issue keys & synthetic roster IDs for idempotent re-seeding or clean reset |

### Core Data Models

```ts
export type Regime = 'ITAR' | 'EAR' | 'EAR99' | 'EXCLUDED' | 'UNCONTROLLED';

export type UsPersonStatus =
  | 'US_CITIZEN'             // 15 CFR §772.1 / 22 CFR §120.62 — Exempt
  | 'US_LPR_GREEN_CARD'      // Lawful Permanent Resident — Exempt
  | 'US_PROTECTED_PERSON'    // 8 U.S.C. §1324b(a)(3) Asylee/Refugee — Exempt
  | 'FOREIGN_PERSON';        // Subject to EAR §734.13 & ITAR §120.50

export interface ActiveAuthorization {
  id: string;                // e.g. "BIS-D1049281" or "DDTC-TAA-2026-0412"
  authority: 'BIS' | 'DDTC';
  type: 'BIS_LICENSE' | 'DDTC_TAA' | 'DDTC_DSP5' | 'ITAR_126_18_VETTING' | 'EAR_TSR' | 'EAR_STA';
  coveredCodes: string[];    // e.g. ["3E001", "3E002"] or ["USML-IV"]
  validFrom: string;         // ISO date "2026-01-15"
  expiresAt: string;         // ISO date "2027-01-15"
  notes?: string;
}

export interface ClearanceProfile {
  memberId: string;          // Jira accountId OR synthetic demo ID ("demo-wei-chen")
  displayName: string;
  emailHint?: string;
  department: string;
  usPersonStatus: UsPersonStatus;
  /** Evaluated under EAR 15 CFR §734.13(b) */
  mostRecentCountry: string; // ISO-2 e.g. "CA"
  /** Evaluated under ITAR 22 CFR §120.50(b) — ALL current & historical citizenships/PRs */
  allCountries: string[];    // ISO-2[] e.g. ["CA", "CN"]
  authorizations: ActiveAuthorization[];
  verifiedByEco: boolean;
  verifiedAt: string;        // ISO timestamp
}

export interface ControlClassification {
  regime: Regime;
  /** ECCN (e.g. "3E001") or USML Category (e.g. "USML-IV", "USML-VIII", "USML-XV") or "EAR99" / "734.8" */
  controlCode: string;
  title: string;             // e.g. "Semiconductor Process Technology (<=3nm)"
  tcpId?: string;            // Technology Control Plan reference e.g. "TCP-2026-04"
  reasonForControl?: string[]; // e.g. ["NS1", "AT1"] — derived automatically from regulations.js
  classifiedBy: string;      // ECO accountId
  classifiedAt: string;
  notes?: string;
}

export interface InheritanceNode {
  sourceType: 'SELF' | 'PARENT_EPIC' | 'LINKED_ISSUE' | 'CONFLUENCE_SPEC' | 'TEAMWORK_GRAPH';
  sourceKey: string;         // e.g. "AERO-10" or "TCP-04: 3nm Lithography Spec"
  sourceUrl?: string;
  classification: ControlClassification;
}

export type VerdictCode =
  | 'CLEAR'                  // US Person, NLR, Excluded (§734.7/§734.8), or Valid Active Authorization
  | 'CLEAR_WITH_WARNING'     // Cleared via active license expiring in <= 30 days
  | 'LICENSE_REQUIRED'       // Blocked: BIS License or DDTC TAA required (eligible country, no valid license)
  | 'PROHIBITED'             // Blocked: ITAR §126.1 or EAR E:1/E:2 Policy of Denial
  | 'UNVERIFIED';            // Blocked (fail-closed): Assignee has no ECO-verified clearance profile

export interface EvaluationResult {
  issueKey: string;
  verdict: VerdictCode;
  allowed: boolean;          // true ONLY for CLEAR or CLEAR_WITH_WARNING
  effectiveClassification: ControlClassification;
  inheritedFrom: InheritanceNode | null; // null if direct classification is most restrictive
  inheritanceChain: InheritanceNode[];
  statutoryPenaltyMaxUsd: number;        // 0 | 374474 (EAR) | 1271078 (ITAR)
  statuteCitations: string[];            // e.g. ["22 CFR §120.50(b)", "22 CFR §126.1", "22 CFR §127.10"]
  matchedAuthorization?: ActiveAuthorization;
  daysUntilLicenseExpiry?: number;
  /** ECO-only detail (redacted before returning to standard users per 8 U.S.C. §1324b) */
  ecoDetail?: {
    evaluatedRule: 'US_PERSON_EXEMPT' | 'EAR_LAST_NATIONALITY' | 'ITAR_ALL_NATIONALITIES' | 'EXCLUDED' | 'FAIL_CLOSED';
    countriesEvaluated: string[];
    triggeringCountries: string[];
    triggeredControlReasons: string[];
  };
  /** Safe public explanation shown to all Jira users without citizenship PII */
  publicReason: string;
  remediationAction: string;
  evaluatedAt: string;
}

export interface AuditReceipt {
  receiptId: string;
  projectKey: string;
  issueKey: string;
  action: 'TRANSITION_BLOCKED' | 'TRANSITION_ALLOWED' | 'MANUAL_VERIFY' | 'AUTO_ASSIGN_CHECK' | 'ECO_CLASSIFY';
  actorAccountId: string;
  assigneeRef: string;       // accountId / memberId (no citizenship stored in audit log!)
  regime: Regime;
  controlCode: string;
  verdict: VerdictCode;
  statutoryPenaltyMaxUsd: number;
  statuteCitations: string[];
  timestamp: string;
  sha256: string;            // SHA-256 over canonical JSON payload for tamper-evidence
}
```

---

## 4. Deterministic Compliance Engine Specification (`src/core/engine.js`)

### Precedence Order for Effective Classification (Inherited Contamination)

When a Jira ticket has both its own classification and linked/parent classifications (via Jira `parent`, `issuelinks`, `remotelinks`, and Teamwork Graph):

$$\text{Strictness: } \texttt{ITAR (100)} > \texttt{EAR Controlled (80)} > \texttt{EAR99 (40)} > \texttt{EXCLUDED (20)} > \texttt{UNCONTROLLED (0)}$$

If two classifications share the same tier (e.g., two EAR ECCNs), merge their `reasonForControl` arrays (union of `NS1`, `MT1`, `NP1`, `RS1`, `AT1`, etc.) so the engine **never downgrades** a stricter control reason!

### Evaluation Decision Tree (Exact Statutory Logic)

1. **Uncontrolled / Excluded (`UNCONTROLLED`, `EXCLUDED` — 15 CFR §734.7 Published / §734.8 Fundamental Research):**
   - Return `CLEAR` (`allowed: true`, `penalty: 0`).
2. **Unassigned ticket:**
   - Return `CLEAR` with note *"Controlled work item — clearance check will enforce on assignment or transition."*
3. **Assignee not found or `!verifiedByEco`:**
   - **Fail-Closed:** Return `UNVERIFIED` (`allowed: false`, penalty = `$1,271,078` if ITAR else `$374,474`).
4. **US Person (`US_CITIZEN`, `US_LPR_GREEN_CARD`, `US_PROTECTED_PERSON`):**
   - Exempt under `15 CFR §772.1` / `22 CFR §120.62` / `8 U.S.C. §1324b(a)(3)`.
   - Return `CLEAR` (`allowed: true`).
5. **Regime = `ITAR` (`22 CFR §120.50(b)`):**
   - Evaluate **`allCountries`** (every current AND historical citizenship/PR).
   - Check if any country is in **`ITAR_126_1_PROSCRIBED`** (`CN`, `RU`, `BY`, `IR`, `KP`, `CU`, `SY`, `VE`, `AF`, `MM`, `SD`, `ZW`, etc.):
     - Check if assignee holds a valid, non-expired `DDTC_TAA` / `DDTC_DSP5` / `ITAR_126_18_VETTING` explicitly matching `controlCode`:
       - If yes and `expiresAt` > today: return `CLEAR` (or `CLEAR_WITH_WARNING` if ≤30 days).
       - Else: return **`PROHIBITED`** (`allowed: false`, `penalty: 1271078`, cites `22 CFR §120.50(b)`, `22 CFR §126.1`, `22 CFR §127.10`).
   - Otherwise (non-§126.1 foreign person, e.g., `CA`, `GB`, `DE`, `IN`, `JP`):
     - ITAR still requires a DDTC license/TAA for foreign persons (unless specific statutory exemption like Canadian/AUKUS/NATO recorded in `authorizations`):
       - Valid active `DDTC` authorization matching `controlCode` → `CLEAR` (or `CLEAR_WITH_WARNING`).
       - Otherwise → **`LICENSE_REQUIRED`** (`allowed: false`, `penalty: 1271078`, cites `22 CFR §120.50(b)`, `22 CFR §127.10`).
6. **Regime = `EAR` (`15 CFR §734.13(b)`):**
   - Evaluate **ONLY `mostRecentCountry`**! *(This is the exact statutory contrast with ITAR!)*
   - Look up `mostRecentCountry` in the embedded **BIS Commerce Country Chart (15 CFR Part 738 Supp. No. 1)** against the ECCN's `reasonForControl` columns (`NS1`, `NS2`, `MT1`, `NP1`, `RS1`, `AT1`, `CC1`).
   - If `mostRecentCountry` is in Country Group **E:1 / E:2** (`CU`, `IR`, `KP`, `SY`) and no valid BIS License → **`PROHIBITED`** (`allowed: false`, `penalty: 374474`).
   - If **zero** control columns are marked `X` for `mostRecentCountry` (e.g., `CA` on `3E001` `NS1/AT1` → Canada has NO `X` on NS1/AT1!) → **`CLEAR` (No License Required / NLR)** (`allowed: true`)!
   - If **one or more** control columns are marked `X`:
     - Check active non-expired `BIS_LICENSE` / `EAR_TSR` / `EAR_STA` authorization covering `controlCode`:
       - Valid → `CLEAR` (or `CLEAR_WITH_WARNING` if expiring in ≤30 days).
       - Expired or missing → **`LICENSE_REQUIRED`** (`allowed: false`, `penalty: 374474`, cites `15 CFR §734.13(b)`, `15 CFR Part 738 Supp. No. 1`, `15 CFR §6.3(c)(6)`).
7. **Regime = `EAR99`:**
   - Evaluate `mostRecentCountry` only against Country Group **E:1 / E:2** embargoed destinations (`CU`, `IR`, `KP`, `SY`).
   - Embargoed without BIS License → **`PROHIBITED`** (`374474`); all other countries → **`CLEAR` (NLR)**.

---

## 5. Privacy Redaction Contract (8 U.S.C. §1324b)

Before any backend resolver or MCP action returns data to a non-ECO caller:
- Strip `ecoDetail.countriesEvaluated`, `ecoDetail.triggeringCountries`, `mostRecentCountry`, and `allCountries`.
- Return ONLY:
  - `verdict`, `allowed`, `effectiveClassification`, `inheritedFrom`, `statutoryPenaltyMaxUsd`, `statuteCitations`, `publicReason` (e.g., *"Assignee does not hold required ITAR authorization for USML-IV technical data."*), and `remediationAction`.
- ECO users receive the full statutory nationality evaluation panel AND can toggle a **"Preview Engineer (Redacted) View"** switch in the UI so judges can witness the privacy boundary live in 1 click!
