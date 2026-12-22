# DeemedGate — Screen Recording Guide (for the user)

You record **video only** (no microphone — narration is added later as TTS). Record each
**clip separately** so a fumble only costs one short retake. Save every clip to
`demo-video/assets/screen-recordings/raw/` with the filename in each section below.

---

## 0. One-time setup BEFORE recording

1. **Browser:** Use Brave/Chrome. Hide the bookmarks bar (`Cmd+Shift+B`). Close extra tabs.
   Make the window large (ideally near 1920×1080). Set page zoom so the DeemedGate panel
   fills the view cleanly (`Cmd+ +` once or twice).
2. **Load demo data:** Open the **Export Control Tower** project page → click
   **1-Click Load Demo Program**. Wait until the 5 tickets + roster are seeded.
3. **Workflow validator (critical for the hard-block clip):** The
   `DeemedGate EAR/ITAR Clearance Validator` must be attached to the
   `To Do/Backlog → In Progress` transition in the project's workflow. If it is not,
   Clip D (the red hard-block modal) will NOT fire. Verify this once before recording.
4. **Reset state:** Make sure the ITAR ticket (reference key `JUDGE-7`) is assigned to
   **Dr. Wei Chen** and sitting in Backlog/To Do, so the block can be demonstrated.

## 1. Recording tool & settings (macOS built-in — free)

- Press **`Cmd+Shift+5`** → choose **"Record Selected Portion"**.
- Drag the capture box tightly around the **browser content area** (exclude the macOS menu
  bar and dock). Keep the box the same for every clip.
- Click **Record**. Stop via the menu-bar stop button or `Cmd+Ctrl+Esc`.
- **Move the mouse slowly and deliberately.** Pause ~2 seconds on every verdict/result so
  there is a clean frame to hold. No need to rush — I trim dead time in editing.
- Do **not** speak. Do **not** show any real email, password, or real personal data.

---

## 2. The clips to record (record in this order)

> Reference issue keys are `JUDGE-6 / JUDGE-7 / JUDGE-9` from the seeded demo. Use whatever
> keys your seeder actually created if the prefix differs.

### Clip A — Control Tower overview  → `rawA-tower.mov`  (~12 s)
- Show the **Export Control Tower** project page.
- Let the **KPI strip** be visible (Controlled Items, Blocks, Expiring Licenses, Unverified,
  **Statutory Exposure Prevented $**). Slowly scroll so the **Exposure Matrix** table shows.
- Hold ~2 s on the KPI strip.

### Clip B — EAR CLEAR  → `rawB-ear-clear.mov`  (~10 s)
- Open ticket **JUDGE-6** (EAR `ECCN 3E001`, assigned to Dr. Wei Chen).
- Show the DeemedGate issue panel. Hold ~3 s on the **green ✓ CLEAR** hero + the
  `EAR · 3E001` badge + the CFR citation (`15 CFR §734.13(b)`).

### Clip C — ITAR PROHIBITED  → `rawC-itar-prohibited.mov`  (~10 s)
- Open ticket **JUDGE-7** (ITAR `USML-IV`, same Dr. Wei Chen).
- Hold ~3 s on the **red ✕ PROHIBITED** hero + the `$1,271,078` exposure + the citation
  (`22 CFR §120.50 / §126.1`).

### Clip D — THE HARD BLOCK (money shot)  → `rawD-hardblock.mov`  (~12 s)
- On **JUDGE-7**, open the status dropdown and move it **Backlog/To Do → In Progress**.
- Jira's **red validator error modal** should appear and BLOCK the transition.
- Hold ~4 s on the red error message so it is clearly readable. This is the most important
  clip in the whole video — make it clean.

### Clip E — 1-Click remediation  → `rawE-reassign.mov`  (~12 s)
- Back on JUDGE-7's DeemedGate panel, use **Reassign to a Cleared Engineer → Marcus Vance**
  (US Person). Show the hero flip to **green ✓ CLEAR** and the `deemed-export-hold` label drop.
- Then move JUDGE-7 **→ In Progress** again — this time it **succeeds**. Hold ~2 s.

### Clip F — Transitive inheritance + fail-closed  → `rawF-inheritance.mov`  (~12 s)
- Open ticket **JUDGE-9** (an unmarked child of an Epic classified `ECCN 3E001`).
- Show the **Inheritance Chain** visualizer (Epic → child, source badge Teamwork Graph /
  Jira Hierarchy) and the **UNVERIFIED — BLOCKED** hero (fail-closed, unverified contractor).
  Hold ~3 s.

### Clip G — Privacy toggle (§1324b)  → `rawG-privacy.mov`  (~10 s)
- On any controlled ticket, flip the **ECO View ↔ Engineer View** toggle.
- Show ECO view with country analysis, then Engineer view with citizenship **redacted**
  (verdict + cleared teammates only). Toggle back and forth once slowly.

### Clip H — MCP inspector + SKILL.md  → `rawH-mcp.mov`  (~12 s)
- Open **Project Page → MCP & Teamwork Graph Inspector** tab.
- Run one tool (e.g. `check-deemed-export` or `explain-regime-rule`) and show the **JSON
  output** — point out it is **PII-redacted**. Hold ~3 s on the JSON.

### Clip I — SHA-256 audit trail  → `rawI-audit.mov`  (~8 s)
- Open the **SHA-256 Audit Trail** tab. Show the immutable receipts list
  (`TRANSITION_BLOCKED`, `TRANSITION_ALLOWED`, `ECO_CLASSIFY`) with hashes. Hold ~3 s.

---

## 3. When done

Tell me "clips ready" and I will:
1. Trim + sequence the clips to the narration beats,
2. Generate the English TTS voiceover + burned-in captions,
3. Reuse the existing cinematic hook/closing clips,
4. Mix music and render the final `demo-video/final/hackathon-demo.mp4` (1080p, <2:50).

If any clip is awkward, just re-record **that one clip** — no need to redo the rest.
