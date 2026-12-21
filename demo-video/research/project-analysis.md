# Project Analysis — DeemedGate

Source of truth: source code inspected 20 Dec 2026 (`src/`, `static/deemedgate/src/`, `manifest.yml`, `test/`). Docs used secondarily. Tests: **50/50 pass** (Node 22).

## Purpose
Deterministic U.S. deemed-export gate for Jira Cloud. Releasing controlled tech data to a foreign person inside the U.S. is legally an export to their nationality country. DeemedGate evaluates EAR 15 CFR §734.13 and ITAR 22 CFR §120.50 **before** a Jira transition, assignment, or AI-agent context pull proceeds.

## Target audience
- Export Control Officers (ECO) / empowered officials in aerospace, defense, semiconductor, satellite, robotics.
- Engineering managers/engineers who must never see raw citizenship data (8 U.S.C. §1324b).
- AI agents (Rovo, Cursor, Claude) via `rovo:mcp` + `SKILL.md`.

## Primary user journey (implemented)
1. ECO installs production app, opens Export Control Tower, clicks **1-Click Load Demo Program** (`demoSeeder.seedDemoProgram`).
2. Engineer opens an issue → issue panel evaluates direct + inherited classification (`graphResolver.resolveIssueEffectiveControl`, `engine.evaluateDeemedExport`).
3. Blocked verdict → workflow validator hard-blocks transition (`workflowValidator`); issue-updated trigger toggles `deemed-export-hold` label.
4. ECO/engineer reassigns to a cleared engineer (`handleReassignToCleared`) → CLEAR → transition succeeds.
5. Agents call MCP tools before pulling specs (`mcpActions`, `SKILL.md` mandatory pre-flight).

## Architecture (from code)
- Forge `nodejs24.x` arm64, `permissions.external` **empty** (manifest.yml:143-156 has scopes only, no external). No external fetch in `src/` — only `requestJira` / `requestTeamworkGraph` (verified by grep).
- `src/core/` pure deterministic engine: `regulations.js` (35+ countries, 15+ control codes, penalties EAR $374,474 / ITAR $1,271,078), `engine.js`, `redaction.js` (§1324b), `audit.js` (canonical JSON + SHA-256).
- Storage: `@forge/kvs`, roster in secret storage (`store.js`).
- UI: React+Vite Custom UI, single bundle routed by Forge context (`App.jsx`): IssuePanelView, ProjectTowerView, RosterManager, WhatIfSimulator, InheritanceGraph, AuditLogTable, McpInspector.

## Existing video assets
- `docs/video/deemedgate-demo.mp4` — English v1, 155.0s, 1920×1080, slideshow.
- `docs/video/deemedgate-demo-v2.mp4` — English v2, 155.1s, 1920×1080/30fps, animated walkthrough of production screenshots (verified, -16.4 LUFS). Asset copied to `assets/screen-recordings/`.
- 12 production screenshots in `assets/screenshots/` (1920×1080).
- No continuous screen recording exists; v2 is an edited motion walkthrough, not a screen capture. This must be stated honestly in the new production.

## Discrepancies docs vs code (report, do not propagate)
1. `docs/SCHEMA.md` repo tree lists 4 test files; actual is 6 (`mcp.test.mjs`, `audit.test.mjs` added). Also SCHEMA §4 says unassigned controlled ticket returns CLEAR-with-reminder — code matches (`engine.js:261-278`), but README's "fail-closed default" phrasing omits that unassigned nuance. Video must say: fail-closed applies to *assigned* unverified/missing profiles; unclassified tickets fail-open in validator.
2. README title mentions Confluence, but manifest has no Confluence module — Confluence TCP specs are reached via Jira remote links + Teamwork Graph (`read:graph:page:confluence`). Do not claim a Confluence app surface.
3. PRD demo roster descriptions are simplified; code roster is canonical (Wei Chen CA/CN no authorizations; Priya BIS expiring +12d; Elena BIS expired -180d; Alex unverified).
