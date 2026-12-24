# DeemedGate — Devpost submission package

Status: ready to submit — public YouTube URL attached. Entrant submits on Devpost manually.

## Project name

DeemedGate

## Elevator pitch

DeemedGate is a deterministic U.S. EAR and ITAR deemed-export gate for Jira. It hard-blocks illegal assignments and workflow transitions inside Atlassian, with zero external APIs.

## Category

Apps for Specialized Industries

## Bonus prize

Best app with Atlassian MCP

## Installation link

https://developer.atlassian.com/console/install/ff7d21c6-0011-4848-b563-73412ae4abe3?signature=AYABeLp%2FFtf7r%2B71xnBRIrL3hOkAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucB2poWkYxXDfs3J2%2BguB7TDQAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDBG2PEJAh5O7U62pFAIBEIA7Gzt%2FTZ3%2FqYhV3CJOyq4XB%2B%2Ff3SYQtjIw8eo0DarFETXa5fLn8b2%2F7j7X5kTLVyeTSymAvjc%2Bd%2F0SPLcAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgH9aAaSNXPOyXQJAflkIJ5dAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMNClGL4BTDyJ2Qlp%2FAgEQgDtQIFSwXgw8UWXG%2FCY0I7CPGYF4JNmzSbiQbMxl0NHT0cc3yw1Caz%2Ba1G7dXKuD3iExSphiabU8ACnAiwAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAYfhY3%2FuW0WzEmTRC3Sq5NAAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAxD473dhpFZFNgY5skCARCAO41b82dGR%2BSXDN4cMA62wYs7CYfsuIoeecCkKdpOJM%2BVqyzzGSGcaNyzOkGazBaf2WveWHzZzJM5uzJ%2FAgAAAAAMAAAQAAAAAAAAAAAAAAAAABbwaSCG%2Bq4BsE%2FnFUIFtXr%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADJmfrn6XBlZ6yTmaHGTRA5KYJZbHvWLAIPjG8bSyP8mGJgG5FvDq49V7gF6wWrHFawtXtuPLwOpqBzpyAqZILNL7mc%3D&product=jira

Unlicensed. Sharing with anyone. Production. Jira.

## Demo video

Local file: `demo-video/final/deemedgate-demo-real.mp4`

- Duration: 2:48 (168.5s)
- Resolution: 1920×1080, 30 fps, H.264 + AAC
- Format: **live screen recording** of the production app on a real Jira Cloud site
  (`one-atlas-cfas.atlassian.net`) — visible cursor, real clicks, real state changes.
  No slideshow, no mockups, no AI-generated footage.
- Audio: English narration
- Captions: burned-in English plus `demo-video/final/deemedgate-demo-real.srt`
- Recorded beats, in order: Export Control Tower KPIs → Blocked/Expiring filters →
  **workflow hard block on AERO-27** (Jira `Transition failed` with the DeemedGate
  statutory message, zoomed) at ~1:02 → encrypted ECO roster → §1324b Engineer View
  redaction → Rovo MCP `check-deemed-export` live JSON → SHA-256 audit receipts

YouTube URL: https://youtu.be/dr3ZQwQT0Pg (public, verified 2026-12-22 — oEmbed 200, `isUnlisted`: false, ~2:41 on YouTube).

## Code / SKILL.md

`SKILL.md` is in the repository root. Agents must call `check-deemed-export` and `find-cleared-engineers` before pulling a controlled spec or proposing an assignee.

Public repository URL: https://github.com/adindamochamad/deemedgate

Privacy and terms: https://gist.github.com/adindamochamad/e48c52869bbeacc9e22f5609fc3ca1a1

## Testing instructions for judges

1. Install the Production link on a Jira Cloud site as a site admin.
2. Create or open any Jira project.
3. Add **Export Control Tower** to project navigation if it is not already pinned (`+` → Apps).
4. Open **Export Control Tower** and click **1-Click Load Demo Program**.
5. Open the EAR epic assigned to Dr. Wei Chen. Verdict: **CLEAR** under EAR 15 CFR §734.13(b).
6. Open the ITAR USML-IV ticket assigned to the same engineer. Verdict: **PROHIBITED**. Hard-block armed.
7. Attach **DeemedGate EAR/ITAR Clearance Validator** to the Backlog → In Progress transition if it is not already on the workflow, then publish.
8. Try to move the ITAR ticket to In Progress. Jira shows a red **Transition failed** toast and the ticket stays in Backlog.
9. On the issue panel, use **1-Click Reassignment** to Marcus Vance. Verdict becomes **CLEAR**, the `deemed-export-hold` label drops, and the transition succeeds.
10. Open the unmarked child ticket. DeemedGate inherits ECCN 3E001 from the parent epic through Teamwork Graph and Jira hierarchy, then fail-closes because the contractor is unverified.
11. Toggle **Engineer View**. Citizenship country codes disappear under 8 U.S.C. §1324b.
12. In the Control Tower, open **Rovo MCP & Graph Inspector**, run `check-deemed-export`, and confirm `privacyRedacted: true`.
13. Open **SHA-256 Audit Trail** to inspect cryptographic receipts.

On a new issue, open **View app actions → DeemedGate Export Control** if the panel is collapsed. If two DeemedGate entries appear, use the production installation.

**Reset Demo** removes the seeded tickets so the flow can be repeated.

## Built with

- Atlassian Forge (`nodejs24.x`, Custom UI)
- Jira Cloud issue panel, project page, workflow validator, and issue-updated trigger
- Teamwork Graph with Jira REST fallback
- Forge KVS and secret storage
- Rovo MCP (`rovo:mcp`)
- SKILL.md for Rovo, Cursor, and Claude

## Text description

### Inspiration

Assigning one Jira ticket inside a U.S. office to the wrong foreign-national engineer can be an illegal export. EAR and ITAR treat that release as a "deemed export" to the engineer's country of nationality — and it is not a niche defense problem. U.S. Citizenship and Immigration Services requires every employer sponsoring an H-1B, O-1, L-1, or TN worker to certify, on Form I-129, whether an EAR/ITAR license is required before that person touches controlled technology. BIS itself names the exposed audience as universities, high-technology R&D, bio-chemical, medical, and computer-sector firms. Most of them make that determination once, in a spreadsheet, at hire time — and never re-check it when the person is later assigned to a controlled ticket.

Enforcement is surging. BIS civil and criminal penalties jumped roughly 18× from about $16M in 2024 to about $324M in 2025, and the cases now hit software and compute companies directly: a $95M penalty against Cadence Design Systems in July 2025 for exporting EDA software and semiconductor design technology, and the record $300M Seagate settlement in 2023. Per-violation statutory maximums reach $374,474 (EAR) and $1,271,078 (ITAR), and a single mis-assignment can be one violation — or, as in Seagate's 429 counts, hundreds. Aerospace, semiconductor, satellite, biotech, quantum, and robotics teams do this work in Jira every day, and AI agents that summarize tickets or suggest assignees can complete the same unauthorized release.

### What it does

DeemedGate evaluates every controlled Jira work item before a transition, assignment, or MCP context pull proceeds.

- The issue panel shows the statutory verdict, inheritance chain, penalty exposure, and cleared engineers.
- The workflow validator hard-blocks `PROHIBITED`, `LICENSE_REQUIRED`, and `UNVERIFIED` transitions.
- The issue-updated trigger applies or removes the `deemed-export-hold` label.
- The Export Control Tower shows program KPIs, the exposure matrix, the ECO roster, the MCP inspector, and the SHA-256 audit trail.
- Four read-only MCP tools let Rovo, Cursor, and Claude run the same deterministic check. `SKILL.md` makes that check mandatory.

Canonical demo split: Dr. Wei Chen (most recent nationality Canada, born PRC) is **CLEAR (NLR)** on ECCN 3E001 and **PROHIBITED** on USML Category IV.

### How it works

The engine in `src/core/` encodes the eCFR rules with no runtime network calls:

- U.S. Person exemption: 15 CFR §772.1, 22 CFR §120.62
- EAR dual-national rule: 15 CFR §734.13(b) — only the most recent nationality
- ITAR dual-national rule: 22 CFR §120.50(b) and §126.1 — every current and prior nationality
- Transitive classification from parent epics, issue links, remote links, and Teamwork Graph
- Fail-closed `UNVERIFIED` when a controlled ticket has no ECO-verified roster profile
- Privacy redaction under 8 U.S.C. §1324b for engineers, workflow errors, and MCP payloads

Every decision writes a SHA-256 audit receipt.

### Statutory accuracy

DeemedGate cites the controlling eCFR sections on the panel, in the workflow error, and in MCP `statuteCitations`. EAR and ITAR disagree for the same dual national because the statutes disagree. The app does not average them, and it does not ask an LLM to interpret them.

### Potential impact and market

DeemedGate's audience is every U.S. company that runs controlled engineering in Jira Cloud and employs foreign nationals — not just defense primes. That includes semiconductor and EDA firms, research universities and national labs, aerospace and NewSpace, drones and robotics, biotech, medical devices, quantum, and AI-compute teams. The deemed-export determination they are already legally required to make (USCIS Form I-129) is exactly the decision DeemedGate automates, at the moment it actually happens: the assignment or the workflow transition.

A critical distinction makes the Jira/Forge placement correct: DeemedGate never stores or transmits controlled technical data. It gates the *assignment and transition decision* using classification metadata and roster clearance. That is why zero external egress is not a limitation but a legal requirement — sending ITAR/EAR technical data to an external LLM would itself be an export, so a deterministic, on-platform engine is the only defensible design, and it keeps the app on the access/assignment layer rather than the controlled artifact.

The ROI is self-evident: a single prevented EAR violation ($374,474) covers the app across a large org for years; a prevented ITAR violation ($1,271,078) covers a decade. The commercial path is an Atlassian Marketplace paid app (per-seat or per-ECO-admin), with expansion into Atlassian Government Cloud, Technology Control Plan roster import, Confluence TCP classification, and license-expiry reminders. Full sourced brief: `docs/IMPACT.md`.

### Runs on Atlassian / zero egress

- `permissions.external` is empty
- Runtime is Forge `nodejs24.x` on `arm64`
- Nationality records live in Forge secret storage
- There is no `fetch()` to an external domain in `src/` or the Custom UI
- MCP and engineer payloads are redacted before they leave the resolver

### Challenges

Forge Custom UI runs in a cross-origin iframe, so live verification used the same resolver path the buttons call. Demo assignees are synthetic roster members so judges can run the full EAR/ITAR split without loading real personnel files. Unmarked child tickets required a hybrid inheritance path: Teamwork Graph first, then Jira parent and issue-link fallback, so a clean judge project still fail-closes.

### What's next

- Marketplace listing and ECO roster import from an existing Technology Control Plan
- Confluence TCP page classification as a first-class inheritance source
- License-expiry reminders for DDTC and BIS authorizations
- Admin analytics for exposure prevented across programs

## Screenshots

1. `docs/screenshots/01-hero-ear-clear-vs-itar-prohibited.png` — EAR CLEAR vs ITAR PROHIBITED
2. `docs/screenshots/02-workflow-validator-red-block.png` — workflow validator red block
3. `docs/screenshots/03-inheritance-chain.png` — inherited ECCN 3E001
4. `docs/screenshots/04-export-control-tower-kpis.png` — Export Control Tower KPIs
5. `docs/screenshots/05-privacy-eco-vs-engineer.png` — ECO vs Engineer privacy
6. `docs/screenshots/06-mcp-skill-sha256-audit.png` — MCP, SKILL.md, SHA-256 audit

## MCP bonus write-up

DeemedGate exposes four deterministic `rovo:mcp` tools: `check-deemed-export`, `find-cleared-engineers`, `audit-project-exposure`, and `explain-regime-rule`. Payloads set `privacyRedacted: true` and omit citizenship country codes. `SKILL.md` requires agents to call `check-deemed-export` before any controlled spec pull, stop on `allowed: false`, and recommend only names returned by `find-cleared-engineers`. The Control Tower MCP inspector invokes the same backend handlers Rovo uses, so judges can verify the tool contract without leaving Jira.
