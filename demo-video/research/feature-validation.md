# Feature Validation — implemented vs partial vs planned

Verified against code + 50 passing tests + prior live production verification on JUDGE project.

## Fully implemented (safe to demonstrate)
| Feature | Evidence |
|---|---|
| Deterministic EAR/ITAR engine, EAR most-recent vs ITAR all-nationalities | `src/core/engine.js`, `regulations.js`; engine.test.mjs hero split |
| U.S. Person exemption, license/expiry logic, fail-closed UNVERIFIED for assigned unverified | engine.js:280+; tests 24-25 |
| Transitive inheritance (Epic/link/remote link/Teamwork Graph + Jira fallback) | `graphResolver.js`, `resolveEffectiveClassification`; inheritance.test.mjs |
| Workflow validator hard-block (company + team-managed) | `workflowValidator.js`, manifest projectTypes; validator.test.mjs; live JUDGE-7 block |
| Issue-updated trigger + `deemed-export-hold` label | `issueUpdatedTrigger.js`, `jiraClient.setHoldLabel` |
| Issue panel: verdict, what-if, classify, reassign, stamp receipt | `issuePanel.js` handlers; IssuePanelView.jsx |
| Export Control Tower: KPIs, exposure matrix, roster, licenses, MCP inspector, audit trail | `projectPage.js`; ProjectTowerView.jsx |
| 1-Click Load/Reset Demo Program (5 synthetic tickets + roster) | `demoSeeder.js` |
| 4 read-only MCP tools + SKILL.md pre-flight | `mcpActions.js`, manifest action/rovo:mcp; mcp.test.mjs |
| §1324b redaction ECO vs Engineer/MCP | `redaction.js`; redaction.test.mjs |
| SHA-256 audit receipts | `audit.js`; audit.test.mjs |
| Zero external egress | manifest permissions: scopes only; grep shows no external fetch |

## Partial / nuanced (demonstrate with precise wording)
- **Unassigned controlled ticket** returns CLEAR with enforcement reminder (not blocked) — enforcement happens on assignment/transition. Do not say "every controlled ticket is always blocked".
- **Unclassified tickets fail-open** in validator by design (only ITAR/EAR assigned-unverified fail-close).
- **Confluence**: no Confluence module; TCP inheritance via remote links/Graph only.
- **Video evidence**: existing footage is screenshots/motion walkthrough, not a continuous screen recording. New cinematic clips must support, never replace, real UI.

## Planned / NOT implemented (never demonstrate)
- Marketplace listing, roster CSV/TCP import, license-expiry notifications, cross-program analytics (README "What's next" in DEVPOST draft).
- Filing BIS/DDTC licenses, classifying new technology, overriding blocks — explicitly out of scope in SKILL.md.
- Any external LLM/legal API — intentionally absent.
