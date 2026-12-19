# DeemedGate — Product Requirements Document (PRD)

> **Event:** Codegeist 2026 (`codegeist2026.devpost.com`)  
> **Category:** Apps for Specialized Industries *(Aerospace, Defense, Semiconductors, Robotics, AI Hardware, R&D)*  
> **Bonus Track:** Best app with Atlassian MCP (`rovo:mcp` + `SKILL.md`) *(also powered natively by Teamwork Graph)*  
> **Runtime:** 100% Atlassian Forge (`Runs on Atlassian` — zero external egress, zero external LLMs)  
> **Deadline:** Dec 22, 2026, 12:00 PM PST (~Dec 23, 03:00 WIB)

---

## 1. The One-Line Pitch & Core Hook

- **One-liner:** Assigning a Jira ticket to the wrong engineer can be a $1.27M federal export violation. **DeemedGate** stops unauthorized EAR and ITAR deemed exports before a transition or AI context pull lands.
- **Insomnia Question:** *"What if assigning one Jira ticket — inside your own US office — just committed an unlicensed federal export?"*
- **Why Jira / Confluence / MCP?** Aerospace, defense, semiconductor, satellite, and robotics organizations run daily engineering in **Jira** and write specs in **Confluence**. Under U.S. law, releasing controlled technology or technical data to a foreign person *inside the United States* is legally an export to their home country (**Deemed Export**). One careless Jira assignment, epic link, watcher add, or IDE MCP context fetch can trigger civil penalties of **$374,474 per EAR violation** (15 CFR §6.3) or **$1,271,078 per ITAR violation** (22 CFR §127.10) plus criminal prosecution.

---

## 2. Target Users & Separation of Duties (8 U.S.C. §1324b Compliant)

1. **Export Control Officer (ECO) / Empowered Official** *(Admin role)*:
   - Maintains the encrypted **Personnel Clearance Roster** in Forge KVS (US Person status, EAR last-nationality, ITAR all-nationalities, active BIS Licenses & DDTC TAAs with ECCN/USML scope and expiry dates).
   - Classifies Epics, Issues, or Confluence Technology Control Plan (TCP) specs (`ITAR USML`, `EAR ECCN`, `EAR99`, `Fundamental Research / Published`).
   - Reviews blocked transitions, signs off verified licenses, and exports SHA-256 tamper-evident audit receipts.
2. **Engineering Manager / Tech Lead / Engineer** *(Standard Jira user)*:
   - Sees **only** the actionable compliance verdict (`CLEAR`, `LICENSE_REQUIRED`, `PROHIBITED`, `UNVERIFIED`), statutory classification, inherited exposure path, and a ranked list of **Cleared Engineers** who can safely take the ticket — **never** raw passport/citizenship details (enforcing anti-discrimination separation under 8 U.S.C. §1324b).
3. **AI Coding Agents / Rovo Studio Agents** *(via `rovo:mcp` + `SKILL.md`)*:
   - Calls deterministic read-only MCP tools (`check-deemed-export`, `find-cleared-engineers`, `audit-project-exposure`) before summarizing, routing, or suggesting assignees on controlled work items.

---

## 3. Core Legal Mechanics (100% Deterministic, Zero LLM Math)

DeemedGate embeds verified U.S. eCFR statutes directly into a pure, zero-dependency JavaScript engine:

| Legal Rule | Statute | Deterministic Behavior in DeemedGate |
|---|---|---|
| **U.S. Person Exemption** | 15 CFR §772.1 / 22 CFR §120.62 / 8 U.S.C. §1324b(a)(3) | U.S. Citizens (incl. dual), Lawful Permanent Residents (Green Card), and Protected Individuals (asylee/refugee) are **exempt** from deemed export restrictions (`CLEAR — US Person`). |
| **EAR Dual-National Rule** | 15 CFR §734.13(b) | Evaluates **ONLY the most recent** country of citizenship or permanent residency against the BIS Commerce Country Chart (15 CFR Part 738 Supp. No. 1) for the ECCN's control reasons (`NS1`, `NS2`, `MT1`, `NP1`, `RS1`, `AT1`, `CC1`). |
| **ITAR Dual-National Rule** | 22 CFR §120.50(b) & §126.1 | Evaluates **ALL current and past** countries of citizenship or permanent residency. Any tie to a **§126.1 proscribed country** (e.g., China, Russia, Iran, North Korea, Belarus, Venezuela, Cuba, etc.) triggers **PROHIBITED (Policy of Denial)** unless an explicit DDTC authorization / §126.18 exception is recorded. |
| **Inherited / Transitive Classification** | "See-Through" TCP Principle | Walks Jira hierarchy (parent Epic), issue links, remote links, and **Teamwork Graph** (`jira:issue` ↔ `confluence:page`). Effective classification = **most restrictive** classification across self + ancestors + linked controlled specs (`ITAR` > `EAR Controlled` > `EAR99` > `Public/Fundamental Research`). |
| **Exclusions & License Exceptions** | 15 CFR §734.7, §734.8, Part 740 (`TSR`, `STA`) | Supports Published Information (§734.7), Fundamental Research (§734.8), `EAR99` (blocked only for E:1/E:2 embargoed destinations), and active BIS Licenses / DDTC TAAs validated for ECCN/USML match and non-expiration. |
| **Fail-Closed Default** | Compliance Safety | Any assigned user missing from the ECO Clearance Roster on a controlled (`ITAR` or `EAR Controlled`) ticket resolves to **`UNVERIFIED` → BLOCKED** until cleared by ECO. Never fails open. |

---

## 4. Product Surfaces (Multi-Surface Forge Architecture)

1. **`jira:issuePanel` — DeemedGate Clearance Panel** *(Hero daily surface)*
   - Displays crisp compliance verdict badge (`CLEAR` / `LICENSE REQUIRED` / `PROHIBITED` / `UNVERIFIED`).
   - Shows **Effective Classification** (direct vs inherited badge, e.g., *Inherited from Epic CHIP-10 [ECCN 3E001]* or *Linked Spec TCP-04*).
   - Shows **Statutory Exposure Banner** ($374,474 EAR / $1,271,078 ITAR per violation) + exact CFR citation.
   - **Dual-National Rule Explainer** (ECO view shows country evaluation breakdown; Engineer view shows privacy-redacted verdict per 8 U.S.C. §1324b).
   - **1-Click Remediation:** Lists **Cleared Replacement Engineers** (`NLR` / `US Person` / `Active License`) with 1-click Reassign button.
   - **1-Click Classification Editor** (ECO sets `USML`, `ECCN`, `EAR99`, `Fundamental Research`, or `Uncontrolled`) + **Stamp SHA-256 Audit Receipt** comment.
   - **Live "What-If Simulator"**: Pick any roster engineer on the panel to preview EAR vs ITAR clearance *before* assigning.

2. **`jira:projectPage` — Export Control Tower (TCP Dashboard)** *(Command center + Judge entry point)*
   - **KPI Strip:** Controlled Issues, Active Blocks / Violations, Expiring Licenses (<30 days), Unverified Assignees, Estimated Statutory Exposure Prevented ($).
   - **Exposure Matrix Tab:** Filterable table of all project tickets showing Effective Regime (`ITAR` / `EAR` / `EAR99`), Inheritance Source, Assignee Verdict, and quick jump to issue.
   - **ECO Clearance Roster & Licenses Tab:** Add/edit personnel profiles, US Person / Dual-National nationalities, active BIS Licenses & DDTC TAAs (with expiry countdown), and Privacy Mode toggle (ECO vs Engineer View preview).
   - **Audit Trail Tab:** Immutable SHA-256 verification receipts with timestamp, ticket key, regime, verdict, and hash.
   - **1-Click "Load Demo Program" Seeder:** Creates a complete realistic **Aerospace & Semiconductor Program** in the current Jira project in <5 seconds:
     - 1 Controlled Semiconductor Epic (`ECCN 3E001 — 3nm Lithography Control`)
     - 1 Controlled ITAR Rocket Propulsion Ticket (`USML Cat IV(i) — Liquid Engine Injector Spec`)
     - 1 Innocent-looking Child Ticket (`Fix thermal sensor telemetry buffer` — unmarked, inherits `ECCN 3E001` from parent Epic!)
     - 1 Active BIS License Ticket (expiring in 12 days — warning state)
     - 1 Fundamental Research Ticket (`15 CFR §734.8` — public university collaboration → `CLEAR`)
     - Pre-seeded ECO Roster featuring **Dr. Wei Chen (Born PRC → Citizen Canada, TN Visa)**, **Elena Rostova (Russia → Expired BIS License)**, **Marcus Vance (US Citizen)**, **Priya Nair (India, Active BIS License for 3E001)**, and **Unverified Contractor**.

3. **`jira:workflowValidator` — Hard Transition Gate** *(Real enforcement)*
   - Works on both **`company-managed`** and **`team-managed`** Jira workflows.
   - Attached to `To Do → In Progress` (or any configured transition).
   - Evaluates effective classification (direct + cached inherited links/epics) against the assignee's clearance profile.
   - Returns `{ result: false, errorMessage: "[DeemedGate BLOCKED] ..." }` when `PROHIBITED`, `LICENSE_REQUIRED`, or `UNVERIFIED` — **physically preventing the Jira transition**.

4. **`trigger` (`avi:jira:updated:issue`) — Real-Time Assignment & Link Guard**
   - Fires automatically when an issue is updated (assignee changed, parent changed, issue linked).
   - Re-evaluates effective classification and applies/removes the `deemed-export-hold` Jira label automatically so violation visibility appears immediately on Kanban/Scrum boards.

5. **`rovo:mcp` + `action` + `SKILL.md` — Deterministic Export Guard for AI Agents**
   - Exposes 4 read-only deterministic MCP tools:
     1. `check-deemed-export` — Evaluates a Jira issue (and optional hypothetical assignee) under EAR/ITAR and returns verdict, CFR citations, penalty exposure, and inheritance chain.
     2. `find-cleared-engineers` — Returns engineers legally cleared to work on a given Jira issue without leaking citizenship PII.
     3. `audit-project-exposure` — Summarizes all blocked/unverified tickets and expiring licenses across a Jira project.
     4. `explain-regime-rule` — Deterministically compares EAR (15 CFR §734.13) vs ITAR (22 CFR §120.50) outcomes for a given ECCN/USML and nationality profile.
   - Accompanied by a clean open-source `SKILL.md` so any MCP-compatible coding agent (Cursor, Claude Code, Rovo Studio) automatically checks DeemedGate before pulling controlled tickets or suggesting assignees.

---

## 5. Ruthless Scope Discipline (What We Cut to Guarantee 100% Polish in 72h)

- **CUT:** External LLM calls or Forge LLM APIs (violates zero-egress ITAR compliance + adds flake risk).
- **CUT:** Complex PDF/CSV export generators (JSON/copyable SHA-256 audit table in UI is cleaner and instant).
- **CUT:** Full 200-country × 50-ECCN manual encyclopedia (ship curated, 100% accurate eCFR dataset covering 35+ key engineering countries — US, Canada, UK, Australia, Japan, South Korea, Germany, France, Netherlands, Taiwan, India, Singapore, Israel, China/PRC, Russia, Belarus, Iran, North Korea, Cuba, Venezuela, etc. — and 15+ real high-tech ECCNs & USML Categories with exact BIS Commerce Country Chart columns and §126.1 flags).
- **CUT:** Separate Confluence app install requirement (query Confluence links via Jira Remote Links + Teamwork Graph `read:graph:page:confluence` from a single Jira installation link so judges install **one** link in 1 click).

---

## 6. Under-3-Minute Winning Demo Script

1. **0:00–0:25 — The Hook:** *"If you assign one Jira ticket inside your Texas office to the wrong dual-national engineer, US law calls that an illegal export — up to $1.27M per violation."* Show `Export Control Tower` KPI banner + `1-Click Load Demo Program`.
2. **0:25–1:15 — The Jaw-Drop (Same Engineer, Same Board, Opposite Federal Law):**
   - Open **Ticket A (`ECCN 3E001` — Semiconductor EAR)** assigned to **Dr. Wei Chen** (born China, now Canadian citizen on TN visa). DeemedGate shows **`CLEAR (NLR)`** — EAR 15 CFR §734.13(b) evaluates *most recent* nationality (Canada).
   - Open **Ticket B (`USML Cat IV(i)` — Propulsion ITAR)** assigned to the **same Dr. Wei Chen**. Try dragging it to `In Progress` → **`jira:workflowValidator` HARD BLOCKS the transition!** DeemedGate explains ITAR 22 CFR §120.50(b) evaluates *all prior nationalities* (China = §126.1 proscribed, $1,271,078 penalty).
   - Click **1-Click Reassign** to **Marcus Vance (US Person)** → status turns `CLEAR` → transition to `In Progress` succeeds!
3. **1:15–1:55 — Transitive Contamination (Teamwork Graph + Hierarchy):**
   - Open **Ticket C (`Fix thermal telemetry`)** — unmarked, looks harmless (`EAR99`). DeemedGate traces parent Epic `ECCN 3E001` + linked spec via Teamwork Graph, inherits `ECCN 3E001`, flags unverified assignee, and auto-tags `deemed-export-hold`.
4. **1:55–2:30 — Privacy-by-Design + Zero-Egress MCP Guard:**
   - Toggle **Engineer View** (8 U.S.C. §1324b redaction: hides citizenship, shows only verdict + cleared teammates).
   - Show **Rovo MCP (`rovo:mcp`) + `SKILL.md`** invoking `check-deemed-export` & `find-cleared-engineers` deterministically — 100% *Runs on Atlassian*, zero external egress.
5. **2:30–2:50 — Close:** SHA-256 tamper-evident audit trail + real enterprise market fit (Aerospace, Defense, Semiconductors, Gov Cloud).
