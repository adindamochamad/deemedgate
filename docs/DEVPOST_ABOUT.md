## Inspiration

Assigning one Jira ticket inside a U.S. office to the wrong foreign-national engineer can be an illegal export. EAR and ITAR treat that release as a **deemed export** to the engineer’s country of nationality — and it is not a niche defense problem.

U.S. Citizenship and Immigration Services already requires every employer sponsoring an H-1B, O-1, L-1, or TN worker to certify, on Form I-129, whether an EAR/ITAR license is required before that person touches controlled technology. BIS names the exposed audience as universities, high-technology R&D, bio-chemical, medical, and computer-sector firms. Most of them make that determination once, in a spreadsheet, at hire time — and never re-check it when the person is later assigned to a controlled ticket.

Enforcement is surging. BIS civil and criminal penalties jumped roughly 18× from about $16M in 2024 to about $324M in 2025, including a $95M penalty against Cadence Design Systems for exporting EDA software. Per-violation statutory maximums reach **$374,474 (EAR)** and **$1,271,078 (ITAR)**. Aerospace, semiconductor, satellite, biotech, quantum, and robotics teams do this work in Jira every day — and AI agents that summarize tickets or suggest assignees can complete the same unauthorized release.

Sourced market brief: [docs/IMPACT.md](https://github.com/adindamochamad/deemedgate/blob/main/docs/IMPACT.md)

## What it does

**DeemedGate** is a deterministic U.S. EAR and ITAR deemed-export gate for Jira Cloud. It evaluates every controlled work item **before** a transition, assignment, or MCP context pull proceeds. The engine runs entirely on Atlassian Forge and never calls an external LLM or legal API.

Canonical demo split: **Dr. Wei Chen** (most recent nationality Canada, born PRC) is `CLEAR (NLR)` on `ECCN 3E001` and `PROHIBITED` on `USML Category IV`.

Surfaces:

1. **`jira:issuePanel`** — statutory verdict, inheritance chain, penalty exposure, ECO vs Engineer view, 1-click reassignment, SHA-256 receipt.
2. **`jira:projectPage`** — Export Control Tower KPIs, exposure matrix, ECO roster, MCP inspector, audit trail, 1-click demo seeder.
3. **`jira:workflowValidator`** — hard-blocks `PROHIBITED`, `LICENSE_REQUIRED`, and `UNVERIFIED` transitions.
4. **`trigger`** — applies or removes the `deemed-export-hold` label on issue updates.
5. **`rovo:mcp`** — four read-only tools for Rovo, Cursor, and Claude. See [SKILL.md](https://github.com/adindamochamad/deemedgate/blob/main/SKILL.md).

## How we built it

The engine in `src/core/` encodes the eCFR rules with **no runtime network calls**:

| Rule | Citation | Behavior |
| --- | --- | --- |
| U.S. Person exemption | 15 CFR §772.1, 22 CFR §120.62 | U.S. citizens, LPRs, and protected individuals are `CLEAR` |
| EAR dual-national rule | 15 CFR §734.13(b) | Evaluate **only the most recent** nationality |
| ITAR dual-national rule | 22 CFR §120.50(b), §126.1 | Evaluate **all current and prior** nationalities |
| Transitive classification | Teamwork Graph + Jira fallback | Inherit the most restrictive control from parent, links, and Graph |
| Fail-closed default | Compliance safety | Controlled ticket with no ECO-verified roster profile is `UNVERIFIED` |
| Privacy | 8 U.S.C. §1324b | Engineers, workflow errors, and MCP payloads never receive citizenship country codes |

Every decision writes a SHA-256 audit receipt. Runtime is Forge `nodejs24.x`. `permissions.external` is empty. Nationality records live in Forge secret storage. There is no `fetch()` to an external domain in `src/` or the Custom UI.

Zero egress is a **legal requirement**: sending ITAR/EAR technical data to an external LLM would itself be an export. DeemedGate never stores or transmits controlled technical data — it gates the *assignment and transition decision*.

## Challenges we ran into

Forge Custom UI runs in a cross-origin iframe, so live verification used the same resolver path the buttons call. Demo assignees are synthetic roster members so judges can run the full EAR/ITAR split without loading real personnel files. Unmarked child tickets required a hybrid inheritance path: **Teamwork Graph first**, then Jira parent and issue-link fallback, so a clean judge project still fail-closes.

## MCP bonus (Best app with Atlassian MCP)

Four deterministic `rovo:mcp` tools:

| Tool | Purpose |
| --- | --- |
| `check-deemed-export` | Evaluate one issue, including inherited control |
| `find-cleared-engineers` | List legally cleared engineers without citizenship PII |
| `audit-project-exposure` | Project-level blocked / unverified / license-warning summary |
| `explain-regime-rule` | Compare EAR vs ITAR for a hypothetical profile |

Payloads set `privacyRedacted: true`. [SKILL.md](https://github.com/adindamochamad/deemedgate/blob/main/SKILL.md) requires agents to call `check-deemed-export` before any controlled spec pull, stop on `allowed: false`, and recommend only names from `find-cleared-engineers`. The Control Tower MCP inspector invokes the **same handlers Rovo uses**.

## Testing instructions for judges

1. Install the Production app (link in *Try it out*) as a site admin.
2. Open any Jira project and pin **Export Control Tower** (`+` → Apps) if needed.
3. Click **1-Click Load Demo Program**.
4. EAR epic assigned to Dr. Wei Chen → **CLEAR** (15 CFR §734.13(b)).
5. ITAR USML-IV ticket, same engineer → **PROHIBITED**. Attach **DeemedGate EAR/ITAR Clearance Validator** to Backlog → In Progress, then try the transition → red **Transition failed** toast.
6. **1-Click Reassignment** to Marcus Vance → **CLEAR**; transition succeeds.
7. Unmarked child ticket inherits `ECCN 3E001` via Teamwork Graph and fail-closes (unverified contractor).
8. Toggle **Engineer View** — citizenship codes disappear (8 U.S.C. §1324b).
9. Run `check-deemed-export` in **Rovo MCP & Graph Inspector** (`privacyRedacted: true`), then open **SHA-256 Audit Trail**.

If two DeemedGate entries appear, use the **production** installation. **Reset Demo** repeats the flow.

## What's next

Marketplace listing, ECO roster import from a Technology Control Plan, Confluence TCP classification, license-expiry reminders for DDTC/BIS, and admin analytics for exposure prevented.

DeemedGate is a compliance aid. It does not replace an empowered official, a Technology Control Plan, or a BIS/DDTC license determination.

**Demo:** https://youtu.be/dr3ZQwQT0Pg  
**Source:** https://github.com/adindamochamad/deemedgate  
**Privacy:** https://gist.github.com/adindamochamad/e48c52869bbeacc9e22f5609fc3ca1a1
