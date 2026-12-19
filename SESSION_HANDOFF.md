# DeemedGate — New Session Bootstrap & Handoff

> Baca file ini + `docs/PRD.md`, `docs/SCHEMA.md`, `docs/STRATEGY.md`, dan `docs/EXECUTION_PLAN.md` di awal sesi baru, lalu langsung eksekusi mulai dari **Phase 1**.

---

## 1. Mission & Competition Context

- **Project:** **DeemedGate** — Deterministic EAR (`15 CFR §734.13`) & ITAR (`22 CFR §120.50`) Deemed Export Control Gate for Jira, Confluence, Teamwork Graph, and MCP Agents.
- **Event:** **Codegeist 2026** (`codegeist2026.devpost.com`)
- **Grand Category:** **Apps for Specialized Industries** ($15,000 + 2× Team '27 tickets)
- **Bonus Track:** **Best app with Atlassian MCP** (`rovo:mcp` + `SKILL.md`, $1,500)
- **Hard Deadline:** **Dec 22, 2026, 12:00 PM PST** (Wed Dec 23, 2026, 03:00 WIB)
- **Target Freeze:** **Tue Dec 22, 2026, 21:00 WIB** (6h safety buffer)
- **Goal:** **1st Place** — build to Championship DoD in `docs/EXECUTION_PLAN.md`.

---

## 2. Verified Local Environment (Already Configured)

- **Workspace Root:** `/Users/mac/Development/deemedgate` (`git` initialized on `main`; old `overruled` workspace already deleted).
- **Node 22 Path:** `/opt/homebrew/opt/node@22/bin` (`v22.23.2`) — prepend `PATH="/opt/homebrew/opt/node@22/bin:$PATH"` for `forge` / `node` commands if default PATH differs.
- **Forge CLI:** `14.2.0` — already logged in as **Adinda Panca (`adindacq@gmail.com`)**, Account ID `712020:5bc4f382-6b5a-4635-897b-f43cfefd6473`.
- **Forge Developer Space ID:** `d031a16f-3b4b-49b7-a423-e997b6216a82`.
- **Live Test Site:** `https://one-atlas-cfas.atlassian.net` (Jira Cloud).

---

## 3. Verified Dec 2026 Forge API Facts (No Guessing)

1. **`jira:workflowValidator`:** Supports lambda `function` + `projectTypes: ['company-managed', 'team-managed']`. Handler receives `{ issue, configuration, context, user, transition, modifiedFields }` and returns `{ result: boolean, errorMessage: string }`.
2. **`rovo:mcp` + `action`:** Define `rovo:mcp` (`key`, `name`, `tools: [...]`) referencing `action` keys (`actionVerb: GET`, `function`, `description`, `inputs`). Include `app.rovo` metadata (`name`, `description`) and `read:chat:rovo` scope.
3. **`@forge/kvs`:** Requires `storage:app` scope. Use `kvs.setSecret` / `kvs.getSecret` for encrypted personnel clearance profiles and `WhereConditions.beginsWith()` (NOT legacy `startsWith`) for prefix queries.
4. **Teamwork Graph (`requestTeamworkGraph`):** Runs `asUser` (`api.asUser().requestTeamworkGraph(...)` or `@forge/bridge`). Always pair with Jira REST API fallback (`parent`, `issuelinks`, `remotelinks`) so newly seeded judge projects evaluate immediately.
5. **Runs on Atlassian:** Keep `permissions.external` completely empty — zero outbound fetch calls, zero external LLMs.

---

## 4. Non-Negotiable Architecture Rules

- **No inline imports** (keep all imports at top of file).
- **Zero external egress** (legally required for ITAR/EAR + qualifies for *Runs on Atlassian*).
- **Fail-closed** on missing/unverified clearance profiles for `ITAR` and `EAR` items.
- **8 U.S.C. §1324b privacy redaction** enforced on backend for non-ECO views and MCP tool responses.
- **1-Click "Load Demo Program"** must seed a complete 5-ticket Aerospace/Semiconductor scenario (including **Dr. Wei Chen** dual-national EAR CLEAR vs ITAR PROHIBITED split) in <5 seconds on any blank Jira project.

---

## 5. Immediate First Command for New Session

Start **Phase 1** from `docs/EXECUTION_PLAN.md`:
1. Scaffold `package.json`, `.gitignore`, `src/core/regulations.js`, `src/core/engine.js`, `src/core/redaction.js`, `src/core/audit.js`.
2. Write the ≥30 golden unit tests in `test/*.test.mjs` and pass **Gate 1 DoD** (`npm test` 100% pass).
3. Proceed sequentially through **Phase 2 → Phase 5**, verifying every Gate DoD before advancing.
