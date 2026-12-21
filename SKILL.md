# DeemedGate Export Control Skill

Use this skill whenever a request involves Jira work items, Confluence specs, engineering assignments, code context pulls, or AI-agent routing on aerospace, defense, semiconductor, satellite, robotics, or other export-controlled programs.

DeemedGate is a deterministic U.S. deemed-export gate. It evaluates EAR (15 CFR §734.13) and ITAR (22 CFR §120.50) clearance inside Atlassian Forge. Do not invent citizenship, license, or penalty facts. Call the tools.

## Mandatory pre-flight

Before you pull a controlled spec, summarize a ticket, propose an assignee, add a watcher, or tell an engineer they can start work:

1. Call `check-deemed-export` with the Jira `issueKey`.
2. If `allowed` is `false`, or `verdict` is `PROHIBITED`, `LICENSE_REQUIRED`, or `UNVERIFIED`, **stop**. Do not fetch technical data, do not recommend the current assignee, and do not mark the work startable.
3. Call `find-cleared-engineers` for that same `issueKey` and propose only people from `clearedEngineers`.
4. If the user asks about a whole project, call `audit-project-exposure` with `projectKey`.
5. If the user asks why EAR and ITAR disagree for a dual national, call `explain-regime-rule`.

Never skip step 1 because a ticket looks routine. Unmarked child tickets can inherit `ECCN 3E001` or `USML` control from a parent Epic, issue link, or Confluence TCP spec.

## Tools

All four tools are read-only, deterministic, and privacy-redacted under 8 U.S.C. §1324b. MCP payloads set `privacyRedacted: true` and omit citizenship country codes.

### `check-deemed-export`

Evaluates one Jira issue, including inherited classification.

Inputs:
- `issueKey` (required) — e.g. `AERO-7`
- `candidateAccountId` (optional) — Atlassian `accountId` or demo roster `memberId` to simulate before assigning

Use the returned `verdict`, `allowed`, `publicReason`, `statuteCitations`, `statutoryPenaltyMaxUsd`, `effectiveClassification`, and `inheritedFrom`. Treat `allowed: false` as a hard stop.

### `find-cleared-engineers`

Returns roster engineers who are legally cleared for the issue (`US Person`, EAR `NLR`, or an active matching BIS/DDTC authorization). Citizenship details are stripped.

Inputs:
- `issueKey` (required)

Only recommend names from `clearedEngineers`. If `clearedCount` is `0`, tell the user an Export Control Officer must update the roster or classification.

### `audit-project-exposure`

Summarizes blocked, unverified, and license-warning work in a project, plus estimated statutory exposure.

Inputs:
- `projectKey` (required) — e.g. `AERO`

Use this before a program review, sprint planning, or any bulk assignment suggestion.

### `explain-regime-rule`

Compares EAR most-recent-nationality vs ITAR all-nationalities for a hypothetical control code and nationality profile. This is a statutory simulator, not a live personnel lookup.

Inputs:
- `controlCode` (required) — e.g. `3E001`, `USML-IV`
- `mostRecentCountry` (required) — ISO-2, e.g. `CA`
- `priorCountriesCsv` (optional) — e.g. `CN,RU`

## Decision rules

- `CLEAR` / `CLEAR_WITH_WARNING` with `allowed: true`: work may proceed. Surface license-expiry warnings when present.
- `LICENSE_REQUIRED`, `PROHIBITED`, `UNVERIFIED`: block assignment, transition, spec pull, and agent context ingestion.
- Missing roster profile on a controlled ticket is fail-closed `UNVERIFIED`. Never treat an unknown person as cleared.
- U.S. Persons are exempt. EAR uses only the most recent nationality. ITAR uses every current and prior nationality, and §126.1 ties are `PROHIBITED` unless a recorded DDTC authorization covers the USML code.
- Do not ask the user for passport or citizenship data in chat. Direct them to the Export Control Officer roster in DeemedGate.
- Do not call external legal APIs or LLMs to recompute the verdict. DeemedGate is the source of truth.

## Example agent flow

User: "Can Dr. Wei Chen start AERO-7, the ITAR injector spec?"

1. `check-deemed-export` `{ "issueKey": "AERO-7" }`
2. If the verdict is `PROHIBITED`, reply that the transition is blocked under 22 CFR §120.50 and quote `publicReason` plus the penalty.
3. `find-cleared-engineers` `{ "issueKey": "AERO-7" }`
4. Offer only cleared replacements, then wait for a human reassignment in Jira.

## Out of scope

This skill does not classify new technology, file BIS/DDTC licenses, or override a DeemedGate block. Classification and roster edits belong to the Export Control Officer in the Jira UI.
