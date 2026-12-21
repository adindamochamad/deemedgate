# DeemedGate — Potential Impact & Market Brief

> Canonical source for the Devpost "Potential Impact" judging criterion, the video
> narration, and the Marketplace story. Every figure here is sourced to a U.S. government
> primary document. Statutory maximums are labeled as per-violation maximums, not measured savings.

## 1. The problem is mandatory, recurring, and enforced — not hypothetical

Releasing controlled technology or source code to a **foreign person inside the United States**
is a **"deemed export"** to that person's country of nationality under **EAR 15 CFR §734.13(b)**
and **ITAR 22 CFR §120.50**. The release can be as ordinary as **assigning a Jira ticket**,
granting repo access, or letting an AI agent summarize a controlled spec for the wrong engineer.

This is not a niche defense concern. Two facts make it a baseline obligation for a large slice of
U.S. technology employers:

- **USCIS Form I-129 deemed-export attestation.** Every U.S. employer petitioning for an
  **H-1B, O-1, L-1, or TN** worker must certify whether an EAR/ITAR license is required *before*
  that foreign national can access controlled technology. The determination is legally required
  per hire, per role — and most companies make it in a spreadsheet, once, at hire time, never
  re-checked when the person is later assigned to a controlled project.
  *(Sources: USCIS Form I-129; Stanford DoResearch; University of Delaware Research Office.)*
- **BIS names the audience directly.** Per BIS, organizations that rely on deemed-export licenses
  are *"universities, high-technology research and development institutions, bio-chemical firms, as
  well as the medical and computer sectors."*
  *(Source: bis.gov — "What is a deemed export?")*

## 2. Who it is for (real, broad audience — EAR first, ITAR second)

| Segment | Why they are exposed | Controlled example |
|---|---|---|
| **Semiconductor / EDA / chip design** | Advanced-computing ECCNs + Entity List + FDP rules; heavy foreign-national workforce | `3E001`, `3B992`, EDA software (the Cadence case) |
| **Research universities & national labs** | I-129 attestation on every foreign scholar; dual-use research | `3E001`, `9E003`, encryption `5E002` |
| **Aerospace, space (NewSpace), drones, robotics** | ITAR USML + dual-use EAR; dual-national engineers | `USML-IV/VIII/XV`, `7E001`, `9E003` |
| **Biotech / medical devices / quantum / AI compute** | Emerging & foundational tech controls; rapid hiring of foreign talent | `1E001`, `3E001`, biotech CCL entries |

The common denominator: **a U.S. company running engineering work in Jira Cloud, employing foreign
nationals, on anything that touches the CCL or USML.** Jira is where the controlled work item —
and the assignment decision that triggers the release — actually lives.

## 3. Enforcement is surging, and it is hitting software/compute companies

| Year / Case | Penalty | Relevance |
|---|---|---|
| **BIS total, 2024 → 2025** | **~$16M → ~$324M** (≈18× increase) | Enforcement posture is escalating fast *(FY2025 BIS Annual Report)* |
| **Cadence Design Systems (Jul 2025)** | **$95M** | EDA **software** + semiconductor design tech to a China Entity List party — a software/tech company, the exact DeemedGate audience |
| **Seagate (Apr 2023)** | **$300M** | Largest standalone administrative penalty in BIS history (EAR via FDP rule) |

Per-violation statutory maximums today: **$374,474 per EAR violation** (15 CFR §6.3, IEEPA
inflation-adjusted) and **$1,271,078 per ITAR violation** (22 CFR §127.10). A single mis-assignment
can be one violation — or, as in Seagate (429 counts) and Cadence, hundreds.

## 4. Why a Jira/Forge app is the right place — and why zero-egress is a feature, not a limit

The riskiest, most frequent deemed-export release is a **human decision made inside the workflow
tool**: who gets assigned, who can move the ticket forward, what an AI agent is allowed to pull.
DeemedGate gates exactly that decision at the exact moment it happens.

Crucially, **DeemedGate never stores or transmits controlled technical data.** It evaluates
*classification metadata and roster clearance* to decide whether an assignment or transition may
proceed. That is why the app runs with `permissions.external` empty and zero outbound calls:

- It resolves the "ITAR data can't live on commercial cloud" objection — DeemedGate operates on
  the *access/assignment layer*, not the controlled artifact.
- Sending ITAR/EAR technical data to an external LLM would itself be an export. A deterministic,
  on-platform engine is therefore not just good engineering — it is **legally required**.
- Determinism means the same inputs always yield the same statutory verdict and citation, with a
  SHA-256 receipt — exactly what an auditor or an empowered official needs.

## 5. Commercial viability & monetization

- **Atlassian Marketplace** paid app, priced per-seat or per-ECO-admin. Compliance tooling commands
  premium pricing because the downside it prevents is measured in six- and seven-figure penalties.
- **ROI is trivial to defend:** a single prevented EAR violation ($374,474) pays for the app across
  an entire large org for years. One prevented ITAR violation ($1.27M) pays for a decade.
- **Expansion paths:** Atlassian Government Cloud listing; ECO roster import from an existing
  Technology Control Plan; Confluence TCP page classification as a first-class inheritance source;
  BIS/DDTC license-expiry reminders; cross-program exposure analytics for compliance leadership.

## 6. One-line impact statement (for video + pitch)

> Every U.S. company that runs controlled engineering in Jira and hires foreign talent must make a
> deemed-export call on every assignment. Today they make it in a spreadsheet, once. DeemedGate makes
> it automatically, deterministically, and auditable — at the exact moment the ticket moves — for a
> fraction of the cost of a single $374,474–$1,271,078 violation.
