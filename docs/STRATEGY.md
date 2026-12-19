# DeemedGate — Codegeist 2026 Winning Strategy & 72-Hour Execution Plan

> **Goal:** 1st Place in **Apps for Specialized Industries** ($15,000 + 2× Team '27 tickets) + **Best app with Atlassian MCP** ($1,500)  
> **Time Remaining:** ~78 hours (Saturday Dec 19, 20:30 WIB → Tuesday Dec 22, 12:00 PM PST / Wed Dec 23, 03:00 WIB)  
> **Operational Target:** Complete build, production deploy, install-link verification, and Devpost submission **6 hours BEFORE deadline** (by Tuesday Dec 22, 21:00 WIB).

---

## 1. Why This Strategy Wins Codegeist 2026

### Category & Bonus Selection (Maximum EV, Minimum Saturation)
- **Grand Category:** **Apps for Specialized Industries**
  - *Software Teams* is hyper-saturated with decision-memory and PR/triage tools.
  - *Specialized Industries* rewards concrete, high-liability regulated domains with hard enforcement (`jira:workflowValidator`).
  - Zero competitors in Deemed Export (EAR/ITAR) across all Codegeist 2026 entries.
- **Bonus Track:** **Best app with Atlassian MCP (`rovo:mcp` + `SKILL.md`)**
  - Fewer entries ship a genuinely necessary, safety-critical `rovo:mcp` + `SKILL.md` package with 4 clean read-only deterministic tools.
  - *Bonus synergy:* We ALSO integrate **Teamwork Graph (`requestTeamworkGraph`)** for transitive Jira↔Confluence inheritance — boosting our **Technological Implementation** score (which is **Tie-Breaker #1**!) without splitting our Devpost bonus claim.

### Judging Rubric Alignment (5 × 20% Equal Weight)

| Criterion (20% each) | What Judges Look For | How DeemedGate Scores 9.5/10 |
|---|---|---|
| **1. Technological Implementation *(Tie-Breaker #1)*** | Deep native Forge architecture, real enforcement, stability, zero bloat | 5 native Forge modules (`jira:issuePanel`, `jira:projectPage`, `jira:workflowValidator`, `trigger`, `rovo:mcp` + `action`), `@forge/kvs` Secret Store encryption, Teamwork Graph traversal with Jira REST fallback, zero external egress (*Runs on Atlassian*), SHA-256 tamper-evident receipts, 30+ automated golden unit tests. |
| **2. Design** | Looks like a real Atlassian enterprise product, zero clutter, scannable hierarchy | High-contrast precision UI using Atlassian Design System tokens: crisp status pills (`CLEAR` / `PROHIBITED` / `LICENSE REQUIRED` / `UNVERIFIED`), visual Inheritance Chain diagram, split ECO vs Engineer Privacy toggle, 1-click remediation buttons. |
| **3. Potential Impact** | Real commercial viability, painful measurable problem | Every US defense, aerospace, chip, satellite, drone, robotics, and R&D university team using Jira Cloud faces $374k–$1.27M/violation liability today. Clear B2B Enterprise / Atlassian Government Cloud Marketplace monetization story. |
| **4. Innovation / Idea** | Non-obvious insight that beats "just ask ChatGPT" | Two unforgettable legal-technical insights: (1) EAR vs ITAR dual-national split on the *same engineer*; (2) Transitive control contamination across Jira Epics & Confluence specs via Teamwork Graph; (3) Why zero-egress Forge is *legally required* (sending ITAR data to external LLMs = an export!). |
| **5. Presentation** | Instant comprehension in <3 min video, effortless judge testing | 1-Click **"Load Demo Program"** creates a live 5-ticket Aerospace/Semiconductor workspace in 5 seconds; 2m45s crisp narrative video hitting the jaw-drop workflow-validator block by 0:55. |

---

## 2. 72-Hour Execution Plan (Strict Checkpoints)

### Phase 1 — Core Engine, Legal Dataset & Golden Tests (Tonight: Dec 19, 21:00–00:30 WIB | ~3.5h)
- [ ] Scaffold `package.json`, `manifest.yml`, `src/core/regulations.js`, `src/core/engine.js`, `src/core/redaction.js`, `src/core/audit.js`.
- [ ] Encode verified eCFR tables:
  - 35+ countries with BIS Country Chart columns (`NS1`, `NS2`, `MT1`, `NP1`, `RS1`, `AT1`, `CC1`) & Country Groups (`A:1`, `A:5`, `D:1`, `D:5`, `E:1`, `E:2`) + ITAR `22 CFR §126.1` proscribed flags.
  - 15+ realistic ECCNs (`3E001`, `3E002`, `4E001`, `5E002`, `9E003`, `7E001`, `6E001`, etc.) & USML Categories (`USML-IV`, `USML-VIII`, `USML-XI`, `USML-XV`, `USML-XIX`) + `EAR99` + `§734.7`/`§734.8`.
- [ ] Write 30+ tests (`node --test test/*.test.mjs`) covering:
  - Dr. Wei Chen dual-national split (`CA` + prior `CN`: `3E001` = CLEAR, `USML-IV` = PROHIBITED).
  - US Citizen / Green Card / Protected Individual exemption.
  - Active vs expired BIS License / DDTC TAA + 30-day warning window.
  - Transitive Epic/Link/Confluence inheritance (never downgrades stricter control).
  - 8 U.S.C. §1324b privacy redaction (zero country codes leaked in non-ECO output).
  - Fail-closed on unverified assignee.
- **Gate 1:** 100% tests passing before touching Forge deploy.

### Phase 2 — Forge App Registration, Backend Modules & Deploy #1 (Sunday Dec 20, Morning–Afternoon | ~8h)
- [ ] Register new Forge app under Developer Space `d031a16f-3b4b-49b7-a423-e997b6216a82` (`forge register`).
- [ ] Implement `src/storage/store.js` (`@forge/kvs` + `setSecret`/`getSecret`).
- [ ] Implement `src/jira/jiraClient.js` & `src/jira/graphResolver.js` (Teamwork Graph + Jira REST fallback).
- [ ] Implement all 5 backend entry points in `src/index.js`:
  - `resolver` (Issue Panel + Project Tower + 1-Click Demo Seeder)
  - `validateTransition` (`jira:workflowValidator`)
  - `onIssueUpdated` (`trigger`)
  - 4 `rovo:mcp` action functions (`mcpCheckDeemedExport`, `mcpFindClearedEngineers`, `mcpAuditProjectExposure`, `mcpExplainRegimeRule`).
- [ ] Run `forge lint` → 0 errors → `forge deploy` + `forge install --site one-atlas-cfas.atlassian.net --product jira`.
- **Gate 2:** Live backend deployed & verified on `one-atlas-cfas.atlassian.net`.

### Phase 3 — Custom UI Craftsmanship (Sunday Night – Monday Afternoon Dec 21 | ~10h)
- [ ] Build crisp React + Vite Custom UI (`static/deemedgate`):
  - **Issue Panel (`IssuePanelView`):** Verdict hero card, Statutory Exposure pill, Inheritance Path visualization, ECO vs Engineer Redaction toggle, What-If Assignee Simulator, 1-Click Cleared Reassignment, 1-Click SHA-256 Receipt stamp.
  - **Project Page (`ProjectTowerView`):** KPI Exposure Strip, 1-Click Load Demo Program button (with instant progress feedback), Exposure Matrix table, ECO Roster & License Manager (add/edit personnel & BIS/DDTC licenses), Audit Log table.
- [ ] Verify responsive layout inside Jira's actual iframe viewport sizes (`large` issue panel + full project page).
- [ ] Configure `DeemedGate EAR/ITAR Clearance Validator` on the Jira workflow transition (`To Do → In Progress`) on `one-atlas-cfas.atlassian.net` and live-test the **hard block**!
- **Gate 3:** Full end-to-end live flow working cleanly on Jira Cloud (issue panel + control tower + workflow validator hard-block + auto-label trigger + Rovo MCP).

### Phase 4 — Production Release, Clean-Site Testing, `SKILL.md` & Media (Monday Night – Tuesday Dec 22 | ~8h)
- [ ] Write polished `SKILL.md` and `README.md` with exact MCP tool usage, statutory references, and install guide.
- [ ] Deploy to **production** (`forge deploy -e production`), enable **Sharing** in Atlassian Developer Console (unlicensed), copy the **Production Installation Link**.
- [ ] **Clean-site smoke test:** Install the production share link on a fresh project, click **Load Demo Program**, verify zero console errors and every flow works out-of-the-box for judges.
- [ ] Capture crisp 16:9 screenshots (Issue Panel EAR Clear vs ITAR Blocked, Workflow Validator Red Error Modal, Inheritance Chain, Export Control Tower, Privacy Redacted Engineer View, MCP Tool Output).
- [ ] Record & edit **2m45s YouTube Demo Video** (public, 1080p, clear English voiceover, key workflow + hard-block in first 60 seconds).
- [ ] Submit complete English **Devpost entry** (Problem, Architecture, Legal Citations, Runs on Atlassian zero-egress proof, Production Install Link, GitHub/Repo + `SKILL.md`, YouTube link) at least **6 hours before deadline**.

---

## 3. Top 5 Risk Mitigations

1. **Risk: `jira:workflowValidator` manifest/scope rejection during `forge deploy`.**
   - *Mitigation:* Test `forge lint` & `forge deploy` early in Phase 2 (Day 1) with exact verified Dec 2026 schema (`function` + `projectTypes: ['company-managed', 'team-managed']`).
2. **Risk: `rovo:mcp` requires `app.rovo` metadata or Rovo product activation on dev site.**
   - *Mitigation:* Include `app.rovo` metadata from Day 1 (`forge lint` verified) and keep all 4 MCP handlers independently testable + invocable from both Rovo Studio and our Control Tower's built-in "MCP Tool Inspector" tab so judges can inspect exact MCP payloads even if their sandbox lacks Rovo license!
3. **Risk: Judge opens a fresh Jira project with zero users/tickets and sees an empty screen.**
   - *Mitigation:* Prominent **1-Click "Load Demo Program"** CTA on BOTH the Project Page and empty Issue Panel! Seeds 5 realistic tickets + links + synthetic ECO roster in <5 seconds, AND allows mapping synthetic demo engineers cleanly alongside real Jira site users.
4. **Risk: Teamwork Graph returns empty on a freshly created project before graph indexing completes.**
   - *Mitigation:* Hybrid resolver — queries Teamwork Graph (`requestTeamworkGraph`) first for cross-product Confluence/Jira edges, and merges seamlessly with real-time Jira REST API (`parent`, `issuelinks`, `remotelinks`) so transitive inheritance works **instantaneously (<200ms)** even 1 second after seeding!
5. **Risk: Solo fatigue / scope creep near deadline.**
   - *Mitigation:* Hard feature freeze Monday Dec 21, 22:00 WIB. Tuesday is strictly for production install verification, video recording, screenshots, and Devpost storytelling.
