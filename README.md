# DeemedGate

Deterministic U.S. **deemed-export** gate for Jira Cloud, Confluence, Teamwork Graph, and AI agents.

Assigning a Jira ticket inside a U.S. office to the wrong engineer can be an illegal export. DeemedGate evaluates **EAR 15 CFR §734.13** and **ITAR 22 CFR §120.50** before a transition, assignment, or MCP context pull proceeds. The engine is fully deterministic, runs on Atlassian Forge, and never calls an external LLM or legal API.

**Codegeist 2026** · Apps for Specialized Industries · Best app with Atlassian MCP

## The problem

Under U.S. export law, releasing controlled technology or technical data to a foreign person *inside the United States* is a "deemed export" to that person's country of nationality. Every U.S. employer sponsoring an H-1B, O-1, L-1, or TN worker must already certify this on USCIS Form I-129 before that person touches controlled technology — and BIS names the exposed audience as universities, high-technology R&D, bio-chemical, medical, and computer-sector firms. Aerospace, defense, semiconductor, satellite, biotech, quantum, and robotics teams do that work in Jira every day:

- A dual national can be **CLEAR** on an EAR semiconductor ticket and **PROHIBITED** on an ITAR propulsion ticket.
- An unmarked child ticket can inherit `ECCN 3E001` from a parent Epic or a linked Confluence TCP spec.
- An AI agent that summarizes the ticket or suggests an assignee can complete the same unauthorized release.

Civil exposure is **$374,474 per EAR violation** (15 CFR §6.3 / IEEPA inflation adjustment) and **$1,271,078 per ITAR violation** (22 CFR §127.10) — and a single mis-assignment can be one violation or hundreds. Enforcement is surging: BIS penalties rose roughly 18× to about $324M in 2025, including a $95M penalty against Cadence Design Systems for exporting EDA software. See [`docs/IMPACT.md`](docs/IMPACT.md) for the sourced market brief.

## Statutory engine

DeemedGate encodes the eCFR rules in `src/core/` with no runtime network calls.

| Rule | Citation | Behavior |
| --- | --- | --- |
| U.S. Person exemption | 15 CFR §772.1, 22 CFR §120.62 | U.S. citizens, LPRs, and protected individuals are `CLEAR` |
| EAR dual-national rule | 15 CFR §734.13(b) | Evaluate **only the most recent** nationality against the BIS Commerce Country Chart |
| ITAR dual-national rule | 22 CFR §120.50(b), §126.1 | Evaluate **all current and prior** nationalities; §126.1 ties are `PROHIBITED` unless a DDTC authorization is recorded |
| Transitive classification | TCP see-through | Inherit the most restrictive control from parent, links, remote links, and Teamwork Graph |
| Exclusions | 15 CFR §734.7, §734.8, EAR99 | Published information, fundamental research, and uncontrolled items stay out of the gate |
| Fail-closed default | Compliance safety | A controlled ticket with no ECO-verified roster profile is `UNVERIFIED` and blocked |
| Privacy | 8 U.S.C. §1324b | Engineers, workflow errors, and MCP tools never receive citizenship country codes |

Canonical demo split: **Dr. Wei Chen** (most recent nationality Canada, born PRC) is `CLEAR (NLR)` on `ECCN 3E001` and `PROHIBITED` on `USML Cat IV`.

## Architecture

```mermaid
flowchart LR
  subgraph Jira["Jira Cloud"]
    Panel["Issue Panel"]
    Tower["Export Control Tower"]
    WF["Workflow Validator"]
    Trigger["Issue Updated Trigger"]
  end

  subgraph Forge["Forge nodejs24.x · Runs on Atlassian"]
    Engine["Deterministic EAR/ITAR engine"]
    Graph["Teamwork Graph + Jira REST fallback"]
    KVS["@forge/kvs + secret roster"]
    Audit["SHA-256 audit receipts"]
    MCP["rovo:mcp tools"]
  end

  Panel --> Engine
  Tower --> Engine
  WF --> Engine
  Trigger --> Engine
  Engine --> Graph
  Engine --> KVS
  Engine --> Audit
  MCP --> Engine
```

Surfaces:

1. **`jira:issuePanel`** — verdict, inheritance chain, statutory exposure, ECO vs Engineer view, what-if simulator, 1-click reassignment, SHA-256 receipt.
2. **`jira:projectPage`** — Export Control Tower KPIs, exposure matrix, ECO roster, audit trail, 1-click demo seeder, MCP inspector.
3. **`jira:workflowValidator`** — hard-blocks `PROHIBITED`, `LICENSE_REQUIRED`, and `UNVERIFIED` transitions.
4. **`trigger`** — re-evaluates on issue updates and applies or removes the `deemed-export-hold` label.
5. **`rovo:mcp`** — four read-only tools for Rovo, Cursor, and Claude. See [`SKILL.md`](SKILL.md).

## Runs on Atlassian

- `permissions.external` is empty.
- Runtime is Forge `nodejs24.x` on `arm64`.
- Personnel nationality records live in Forge secret storage.
- MCP and engineer payloads are redacted before they leave the resolver.
- There is no `fetch()` to an external domain in `src/` or the Custom UI.

## Install and first-run

1. Install the Production app on a Jira Cloud site as a site admin using the [Production Installation Link](docs/RELEASE.md).
2. Open a company-managed or team-managed project.
3. Go to **Project settings → Apps → Export Control Tower**, or open the project page **Export Control Tower**.
4. Click **1-Click Load Demo Program**. The seeder creates five aerospace/semiconductor tickets, the synthetic ECO roster, and the Epic/link inheritance path in a few seconds.
5. Open an issue and choose **View app actions → DeemedGate Export Control**.

### Attach the workflow validator

The validator is declared for company-managed and team-managed projects. On the workflow transition that should be gated (typically **Backlog / To Do → In Progress**):

1. Open the project workflow editor.
2. Add the **DeemedGate EAR/ITAR Clearance Validator**.
3. Save and publish the workflow.

A blocked transition returns a red Jira error that names the verdict, regime, control code, public reason, and maximum civil penalty. The message is privacy-redacted.

### 1-click demo flow

After seeding:

1. Open the EAR Epic (`ECCN 3E001`) assigned to Dr. Wei Chen → **CLEAR**.
2. Open the ITAR ticket (`USML-IV`) assigned to the same engineer → **PROHIBITED**. Try **In Progress** → the workflow validator blocks the move.
3. Use **1-Click Reassign** to Marcus Vance (U.S. Person) → **CLEAR**, then transition succeeds.
4. Open the unmarked child ticket → inherited `ECCN 3E001` from the Epic, unverified contractor, `deemed-export-hold`.
5. Toggle **Engineer View** to confirm citizenship fields disappear.
6. In the Control Tower, run the MCP inspector tools and confirm `privacyRedacted: true`.

**Reset Demo** removes the seeded tickets and roster so the flow can be repeated.

## MCP tools

| Tool | Purpose |
| --- | --- |
| `check-deemed-export` | Evaluate one issue, including inherited control |
| `find-cleared-engineers` | List legally cleared roster engineers without citizenship PII |
| `audit-project-exposure` | Project-level blocked/unverified/license-warning summary |
| `explain-regime-rule` | Compare EAR vs ITAR for a hypothetical control code and nationality profile |

Agents must follow [`SKILL.md`](SKILL.md): call `check-deemed-export` and `find-cleared-engineers` before pulling specs or proposing assignees.

## Local development

Requirements: Node.js 22, Forge CLI 14.2.0, and a logged-in Atlassian developer account.

```bash
export PATH="/opt/homebrew/opt/node@22/bin:$PATH"
npm install
npm --prefix static/deemedgate install
npm test
npm run build:ui
npm run lint:forge
forge deploy -e development
forge install --site <your-site>.atlassian.net --product jira -e development
```

`npm test` runs the golden legal suite (engine, redaction, inheritance, validator, audit, MCP). Keep `permissions.external` empty.

Production:

```bash
forge deploy -e production
```

Then enable **Sharing** in the Atlassian Developer Console and copy the Production Installation Link.

## Repository layout

```text
manifest.yml                 Forge modules, scopes, app.rovo
SKILL.md                     Agent instructions for MCP clients
src/core/                    Deterministic EAR/ITAR engine
src/handlers/                Validator, trigger, MCP actions
src/resolvers/               Issue panel, Control Tower, demo seeder
static/deemedgate/           React Custom UI
test/                        Golden unit tests
docs/                        PRD, schema, strategy, execution plan
```

## License and use

DeemedGate is a compliance aid for engineering workflow control. It does not replace an empowered official, a Technology Control Plan, or a BIS/DDTC license determination.
