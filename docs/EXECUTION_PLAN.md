# DeemedGate — Master Todo List, Kerangka Kerja & Championship Definition of Done (DoD)

> **Target:** 1st Place — **Apps for Specialized Industries** ($15,000 + 2× Team '27) + **Best app with Atlassian MCP** ($1,500)  
> **Hard Deadline:** Dec 22, 2026, 12:00 PM PST (Wed Dec 23, 03:00 WIB)  
> **Internal Freeze:** Tue Dec 22, 21:00 WIB *(6 jam buffer sebelum deadline)*  
> **Rule of Execution:** Tidak boleh lanjut ke fase berikutnya sebelum **Gate DoD** fase sebelumnya **100% PASS** (zero skipped tests, zero mocked-out enforcement, zero lint errors).

---

## Kerangka Kerja Utama (End-to-End Engineering Pipeline)

```text
[Phase 1: Deterministic Engine & Legal Golden Suite]
        │  Gate 1: ≥30 unit tests PASS, 0 external deps, SHA-256 & §1324b redaction verified
        ▼
[Phase 2: Forge App Registration, Storage, Graph, Validator, Trigger, MCP]
        │  Gate 2: `forge lint` = 0 errors, `forge deploy` + `install` live on one-atlas-cfas.atlassian.net
        ▼
[Phase 3: Enterprise Custom UI (Issue Panel + Export Control Tower + 1-Click Demo)]
        │  Gate 3: Vite build clean, zero console errors, responsive in Jira iframe, 1-click demo <5s
        ▼
[Phase 4: Live End-to-End Enforcement & Judge-Friction Proof]
        │  Gate 4: Workflow Validator HARD-BLOCKS ITAR transition live + auto-label + MCP tool verified
        ▼
[Phase 5: Production Release, Clean-Site Smoke Test, SKILL.md, Video <3m & Devpost]
        │  Gate 5: Production Share Link tested on fresh project, 2m45s video uploaded, Devpost submitted ≥6h early
        ▼
      [DONE — CHAMPIONSHIP READY]
```

---

## Global Non-Negotiables (Championship Quality Bar)

Setiap baris kode dan setiap permukaan UI wajib mematuhi 7 hukum keras ini:

1. **Zero External Egress (*Runs on Atlassian*):** `permissions.external` di `manifest.yml` HARUS kosong. Zero `fetch()` ke domain eksternal, zero external LLM API. Semua komputasi 100% deterministik di dalam Forge `nodejs24.x`.
2. **Fail-Closed Compliance:** Jika klasifikasi adalah `ITAR` atau `EAR` dan assignee tidak ada di ECO Roster atau belum `verifiedByEco`, hasil HARUS `UNVERIFIED` (`allowed: false`). Tidak pernah fail-open.
3. **Zero PII Leakage (`8 U.S.C. §1324b`):** Endpoint untuk user non-ECO dan tool MCP HARUS melewati `redactEvaluationForRole()` sehingga kode negara kewarganegaraan tidak pernah terkirim di payload non-ECO.
4. **Zero Dead Buttons / Zero Fake States:** Setiap tombol di UI (Load Demo Program, Reassign to Cleared Engineer, Classify Issue, What-If Simulator, Stamp SHA-256 Receipt, Save Roster/License, Privacy View Toggle) HARUS benar-benar menulis ke Jira / `@forge/kvs` dan bertahan setelah page refresh.
5. **Hybrid Graph Resilience:** Transitive inheritance memakai Teamwork Graph (`requestTeamworkGraph`) **dan** fallback real-time Jira REST (`parent`, `issuelinks`, `remotelinks`) sehingga langsung akurat <200ms walau di proyek sandbox baru milik juri.
6. **Clean Code Discipline:** Semua import di bagian atas file (no inline imports), modular, zero unused dependencies, zero `console.error` / unhandled promise rejection saat runtime.
7. **Judge 10-Second Rule:** Juri yang baru install Production Link di project kosong harus langsung melihat tombol **1-Click Load Demo Program** dan menyaksikan momen "EAR CLEAR vs ITAR BLOCKED" dalam <30 detik tanpa setup manual.

---

## Master Todo List (Fase 1 sampai Done)

### PHASE 1 — Core Deterministic Engine & eCFR Legal Dataset (~3.5 jam)
- [ ] **1.1** Inisialisasi `package.json` (root Forge backend: `@forge/api`, `@forge/resolver`, `@forge/kvs`), `.gitignore`, dan struktur `src/core/*`.
- [ ] **1.2** Bangun `src/core/regulations.js` berisi dataset hukum terverifikasi:
  - [ ] 35+ negara dengan kolom **BIS Commerce Country Chart** (`15 CFR Part 738 Supp. No. 1`: `NS1`, `NS2`, `MT1`, `NP1`, `RS1`, `AT1`, `CC1`) + Country Group (`A:1`, `A:5`, `D:1`, `D:5`, `E:1`, `E:2`).
  - [ ] Daftar negara proscribed **ITAR `22 CFR §126.1`** (`CN`, `RU`, `BY`, `IR`, `KP`, `CU`, `SY`, `VE`, `AF`, `MM`, `SD`, `ZW`, dll.).
  - [ ] 15+ kode kontrol teknologi nyata (`3E001`, `3E002`, `4E001`, `5E002`, `6E001`, `7E001`, `9E003`, `USML-IV`, `USML-VIII`, `USML-XI`, `USML-XV`, `USML-XIX`, `EAR99`, `734.7`, `734.8`).
  - [ ] Konstanta denda sipil resmi: EAR **$374,474** (`15 CFR §6.3(c)(6)`), ITAR **$1,271,078** (`22 CFR §127.10`).
- [ ] **1.3** Bangun `src/core/engine.js`:
  - [ ] Fungsi `resolveEffectiveClassification(direct, inheritedNodes)` dengan presedensi `ITAR (100) > EAR (80) > EAR99 (40) > EXCLUDED (20) > UNCONTROLLED (0)` dan union `reasonForControl`.
  - [ ] Fungsi `evaluateDeemedExport({ issueKey, classification, inheritedFrom, inheritanceChain, assigneeProfile, referenceDate })`:
    - [ ] US Person exemption (`US_CITIZEN`, `US_LPR_GREEN_CARD`, `US_PROTECTED_PERSON`).
    - [ ] EAR `15 CFR §734.13(b)` (hanya `mostRecentCountry`).
    - [ ] ITAR `22 CFR §120.50(b)` (semua `allCountries` termasuk historis + `§126.1` Policy of Denial).
    - [ ] Validasi lisensi aktif (`BIS_LICENSE`, `DDTC_TAA`, `DDTC_DSP5`, `ITAR_126_18_VETTING`, `EAR_TSR`, `EAR_STA`), cek match `controlCode`, cek expired, dan warning window `<= 30 hari` (`CLEAR_WITH_WARNING`).
    - [ ] Fail-closed `UNVERIFIED` jika profil kosong atau `!verifiedByEco`.
  - [ ] Fungsi `findClearedEngineers(classification, roster, referenceDate)` mengurutkan rekomendasi engineer yang legal (`US Person` → `NLR` → `Active License`).
- [ ] **1.4** Bangun `src/core/redaction.js` (`8 U.S.C. §1324b` redactor untuk Engineer/MCP vs ECO).
- [ ] **1.5** Bangun `src/core/audit.js` (canonical JSON + `node:crypto` SHA-256 tamper-evident receipt).
- [ ] **1.6** Tulis test suite komprehensif di `test/`:
  - [ ] `test/engine.test.mjs` (minimal 20 kasus uji: Dr. Wei Chen EAR vs ITAR split, US Person, expired license, expiring <30d warning, E:1/E:2 embargo pada EAR99, Fundamental Research §734.8, unverified fail-closed).
  - [ ] `test/inheritance.test.mjs` (parent Epic ECCN turun ke child EAR99, linked ITAR mengalahkan direct EAR, union control reasons, tidak pernah downgrade).
  - [ ] `test/redaction.test.mjs` (verifikasi zero country code / zero citizenship field di output non-ECO & MCP).
  - [ ] `test/audit.test.mjs` (deterministic SHA-256 reproducibility & tamper detection).

**GATE 1 DoD (WAJIB PASS):**
- [ ] `npm test` (`node --test test/*.test.mjs`) menjalankan **≥30 tests** dengan **100% PASS (0 fail, 0 skip)**.
- [ ] Zero external npm runtime dependencies di `src/core/*`.

---

### PHASE 2 — Forge Registration, Storage, Hybrid Graph, Validator, Trigger & MCP (~6–8 jam)
- [ ] **2.1** Tulis `manifest.yml` lengkap sesuai `docs/SCHEMA.md` (5 modul: `jira:issuePanel`, `jira:projectPage`, `jira:workflowValidator`, `trigger`, `rovo:mcp` + 4 `action` + `app.rovo`, 0 `permissions.external`).
- [ ] **2.2** Daftarkan app baru di Developer Space `d031a16f-3b4b-49b7-a423-e997b6216a82`:
  - Jalankan `forge register --developer-space-id d031a16f-3b4b-49b7-a423-e997b6216a82` (atau `forge register` dan pilih space tsb) agar `app.id` terisi valid di `manifest.yml`.
- [ ] **2.3** Bangun `src/storage/store.js` memakai `@forge/kvs`:
  - [ ] `getEcoConfig` / `saveEcoConfig` (auto-bootstrap installer/first user sebagai ECO agar demo langsung smooth).
  - [ ] `listRosterIndex`, `getProfileSecret` (`kvs.getSecret`), `saveProfileSecret` (`kvs.setSecret`), `deleteProfile`.
  - [ ] `getIssueClassification`, `setIssueClassification`, `getEffectiveCache`, `setEffectiveCache`.
  - [ ] `appendAuditReceipt`, `listAuditReceipts(projectKey)` memakai `WhereConditions.beginsWith`.
- [ ] **2.4** Bangun `src/jira/jiraClient.js` & `src/jira/graphResolver.js`:
  - [ ] Read issue details (summary, status, assignee, parent, issuelinks, labels, project).
  - [ ] Read remote links (`GET /rest/api/3/issue/{key}/remotelink`) untuk mendeteksi tautan Confluence TCP spec.
  - [ ] Query Teamwork Graph (`api.asUser().requestTeamworkGraph(...)`) untuk edge Jira↔Confluence & parent/linked issue; gabungkan dengan Jira REST fallback tanpa crash jika TWG belum terindeks.
  - [ ] Helper tulis Jira: `setHoldLabel(issueKey, shouldHold)`, `assignIssue(issueKey, accountId)`, `postComplianceReceiptComment(issueKey, receipt)`.
- [ ] **2.5** Bangun seluruh handler backend & ekspor dari `src/index.js`:
  - [ ] `src/handlers/workflowValidator.js` — `validateTransition(args)` mengembalikan `{ result, errorMessage }`, membaca `modifiedFields.assignee` (jika assignee diubah di layar transisi!) + Jira REST + KVS `effective` cache + menulis `AuditReceipt` (`TRANSITION_BLOCKED` / `TRANSITION_ALLOWED`).
  - [ ] `src/handlers/issueUpdatedTrigger.js` — `onIssueUpdated(event)` mengevaluasi ulang klasifikasi & otomatis menambah/menghapus label `deemed-export-hold`.
  - [ ] `src/handlers/mcpActions.js` — 4 tool read-only (`mcpCheckDeemedExport`, `mcpFindClearedEngineers`, `mcpAuditProjectExposure`, `mcpExplainRegimeRule`), semua melewati `redaction.js`.
  - [ ] `src/resolvers/issuePanel.js`, `src/resolvers/projectPage.js`, `src/resolvers/demoSeeder.js` (1-Click Load Demo Program yang idempoten: buat 5 tiket Aerospace/Semiconductor + parent/link + synthetic ECO roster dengan **Dr. Wei Chen**, **Marcus Vance**, **Priya Nair**, **Elena Rostova**, **Unverified Contractor**).
- [ ] **2.6** Tulis `test/validator.test.mjs` untuk memverifikasi perilaku allow/block & fail-closed pada `workflowValidator`.
- [ ] **2.7** Verifikasi build sementara, jalankan `forge lint` → **0 errors**, `forge deploy`, dan `forge install --site one-atlas-cfas.atlassian.net --product jira`.

**GATE 2 DoD (WAJIB PASS):**
- [ ] `forge lint` menghasilkan **0 errors, 0 critical warnings**.
- [ ] `forge deploy` ke environment `development` sukses 100%.
- [ ] App terpasang bersih di `https://one-atlas-cfas.atlassian.net` dengan seluruh scopes aktif.
- [ ] Semua unit test (`npm test`) 100% PASS.

---

### PHASE 3 — Enterprise Custom UI Craftsmanship (~8–10 jam)
- [ ] **3.1** Setup `static/deemedgate/` (React 18/19 + Vite + `@forge/bridge`, `base: './'` di `vite.config.js`, ikon SVG crisp `deemedgate-icon.svg`).
- [ ] **3.2** Bangun sistem desain presisi (`src/styles/theme.css`) selaras Atlassian Design System:
  - [ ] Warna semantik kontras tinggi: `CLEAR` (hijau emerald), `CLEAR_WITH_WARNING` (amber), `LICENSE_REQUIRED` (oranye), `PROHIBITED` (merah crimson), `UNVERIFIED` (ungu/abu gelap).
  - [ ] Tipografi bersih, angka monospaced untuk ECCN/USML/CFR/denda/SHA-256 hash, nol clutter.
- [ ] **3.3** Bangun **`IssuePanelView.jsx`** (Hero Daily Surface):
  - [ ] **Verdict Hero Card:** Status badge besar, Effective Classification (`USML-IV` / `ECCN 3E001`), Statutory Exposure (`$1,271,078 max civil penalty`), dan CFR citations.
  - [ ] **Inheritance Chain Visualizer:** Menampilkan visual jalur pewarisan (`Epic AERO-1 [ECCN 3E001]` → `Child AERO-3 [Inherited]`) + badge sumber (`Teamwork Graph` / `Jira Hierarchy` / `Direct`).
  - [ ] **ECO vs Engineer Privacy Toggle (`8 U.S.C. §1324b`):** Switch langsung di header untuk menunjukkan perbedaan tampilan ECO (detail negara EAR vs ITAR) vs tampilan Engineer (ter-redaksi penuh).
  - [ ] **What-If Assignee Simulator:** Dropdown pilih engineer mana pun dari roster (termasuk Dr. Wei Chen!) untuk melihat real-time apakah EAR vs ITAR memblokir *sebelum* assign.
  - [ ] **1-Click Remediation:** Daftar **Cleared Engineers** lengkap dengan badge alasan (`US Person` / `NLR` / `Active BIS License`) + tombol **Reassign** (untuk Jira user nyata) atau **Apply Demo Assignment**.
  - [ ] **Quick Classification Controls (ECO)** + tombol **Stamp SHA-256 Audit Receipt** (menulis komentar ter-redaksi + menyimpan hash ke KVS).
  - [ ] **Empty-State CTA:** Jika proyek belum punya demo data, tampilkan 1 tombol cepat menuju / menjalankan Demo Program.
- [ ] **3.4** Bangun **`ProjectTowerView.jsx`** (Export Control Tower):
  - [ ] **Top Header + 1-Click "Load Demo Program" Button** (plus tombol Reset Demo agar bisa diulang bersih untuk rekam video).
  - [ ] **KPI Exposure Strip:** Controlled Items, Active Violations/Blocks, Expiring Licenses (<30d), Unverified Assignees, Statutory Exposure Prevented ($).
  - [ ] **Tab 1 — Exposure Matrix:** Tabel seluruh tiket terklasifikasi + filter (`ALL`, `BLOCKED`, `WARNING`, `CLEAR`) + klik langsung ke issue.
  - [ ] **Tab 2 — ECO Clearance Roster & Licenses (`RosterManager.jsx`):** CRUD personel (US Person / Dual-National EAR & ITAR countries + lisensi BIS/DDTC + tanggal kedaluwarsa + badge warning <30 hari).
  - [ ] **Tab 3 — MCP & Teamwork Graph Inspector:** Panel interaktif untuk menjalankan 4 tool MCP (`check-deemed-export`, `find-cleared-engineers`, `audit-project-exposure`, `explain-regime-rule`) dan melihat JSON output persis seperti yang diterima AI agent (ter-redaksi PII!).
  - [ ] **Tab 4 — SHA-256 Audit Trail (`AuditLogTable.jsx`):** Tabel immutable receipts dengan tombol copy hash & ringkasan aksi (`TRANSITION_BLOCKED`, `TRANSITION_ALLOWED`, `ECO_CLASSIFY`).

**GATE 3 DoD (WAJIB PASS):**
- [ ] `npm run build:ui` sukses dengan **0 errors** dan ukuran bundle ramping.
- [ ] `jira:issuePanel` tampil presisi tanpa horizontal scroll / clipping di viewport Jira.
- [ ] `jira:projectPage` tampil presisi dengan semua 4 tab hidup & persistent setelah reload.
- [ ] **Zero browser console errors** pada Chrome DevTools di kedua surface.

---

### PHASE 4 — Live End-to-End Enforcement & Adversarial QA (~4 jam)
- [ ] **4.1** Deploy versi UI + backend terbaru ke `one-atlas-cfas.atlassian.net`.
- [ ] **4.2** Buka Export Control Tower → klik **1-Click Load Demo Program** → ukur waktu (<5 detik) & pastikan 5 tiket + parent/link + roster terbentuk utuh.
- [ ] **4.3** Pasang **`DeemedGate EAR/ITAR Clearance Validator`** di workflow project Jira pada transisi `To Do → In Progress`.
- [ ] **4.4** Eksekusi **5 Skenario Uji Wajib (Live di Jira Cloud)**:
  - [ ] **Uji 1 (EAR vs ITAR Split):** Dr. Wei Chen pada tiket `ECCN 3E001` → `CLEAR (NLR)`, transisi ke `In Progress` **BERHASIL**.
  - [ ] **Uji 2 (Hard Block):** Dr. Wei Chen pada tiket `USML-IV` → `PROHIBITED ($1,271,078)`, transisi ke `In Progress` **DIBLOKIR FISIK** oleh modal error merah Jira dari `jira:workflowValidator`!
  - [ ] **Uji 3 (1-Click Remediation):** Reassign tiket `USML-IV` ke Marcus Vance (`US Person`) → status jadi `CLEAR` → transisi ke `In Progress` **BERHASIL** + SHA-256 receipt tercatat di Audit Trail.
  - [ ] **Uji 4 (Transitive Inheritance + Trigger):** Tiket polos child dari Epic `ECCN 3E001` → otomatis mewarisi `ECCN 3E001`, auto-label `deemed-export-hold` muncul saat di-assign ke contractor unverified, dan transisi **DIBLOKIR**.
  - [ ] **Uji 5 (Privacy + MCP):** Toggle Engineer View → tidak ada kode negara bocor; uji 4 tool MCP (via Rovo Studio jika tersedia + MCP Inspector) → respons akurat & bebas PII.

**GATE 4 DoD (WAJIB PASS):**
- [ ] Semua 5 Skenario Uji Wajib lulus 100% di `one-atlas-cfas.atlassian.net` dan terkonfirmasi di `forge logs` (zero uncaught exception).

---

### PHASE 5 — Production Release, `SKILL.md`, Video <3m & Devpost Submission (~6–8 jam)
- [ ] **5.1** Tulis **`SKILL.md`** yang tajam & langsung pakai untuk Rovo / Cursor / Claude Code (instruksi wajib panggil `check-deemed-export` & `find-cleared-engineers` sebelum menarik spec atau mengusulkan assignee).
- [ ] **5.2** Tulis **`README.md`** kelas enterprise (problem statement, statutory citations eCFR, architecture diagram, Runs on Atlassian zero-egress guarantee, workflow validator setup guide, 1-click demo guide, local test instructions).
- [ ] **5.3** Deploy ke **Production:**
  - [ ] `forge deploy -e production`
  - [ ] Aktifkan **App Sharing** (unlicensed, production environment) di Atlassian Developer Console → salin **Production Installation Link**.
- [ ] **5.4** **Clean-Site / Clean-Project Judge Test:**
  - [ ] Install Production Installation Link, buka proyek Jira baru yang benar-benar kosong.
  - [ ] Klik **1-Click Load Demo Program** dan ulangi seluruh demo flow dari nol (pastikan pengalaman juri 100% mulus tanpa butuh manual hack).
- [ ] **5.5** Ambil **5–6 Screenshot 16:9 Resolusi Tinggi (bersih, tidak terpotong)**:
  1. Hero split: Dr. Wei Chen `EAR 3E001 = CLEAR` vs `ITAR USML-IV = PROHIBITED`.
  2. Live **Jira Workflow Validator Red Block Modal** saat mencoba memindahkan tiket ITAR ke `In Progress`.
  3. **Inheritance Chain** (tiket polos mewarisi `ECCN 3E001` dari Epic + Teamwork Graph).
  4. **Export Control Tower** (KPI Exposure Prevented + Exposure Matrix + Expiring License).
  5. **Privacy Toggle (`8 U.S.C. §1324b`)** ECO View vs Redacted Engineer View.
  6. **Rovo MCP (`rovo:mcp`) + `SKILL.md`** deterministic check & SHA-256 Audit Trail.
- [ ] **5.6** Rekam & edit **YouTube Demo Video (2m30s–2m50s, public/unlisted sesuai aturan Devpost, 1080p, audio jelas bahasa Inggris)**:
  - [ ] 0:00–0:25 Hook ($1.27M deemed export inside a US office) + Control Tower.
  - [ ] 0:25–1:15 Dr. Wei Chen EAR CLEAR → ITAR **Workflow Validator HARD BLOCK** → 1-Click Reassign → UNBLOCKED.
  - [ ] 1:15–1:50 Transitive Inheritance (Teamwork Graph + Epic) + auto-label trigger.
  - [ ] 1:50–2:25 Privacy-by-Design (`8 U.S.C. §1324b`) + Zero-Egress *Runs on Atlassian* + `rovo:mcp` & `SKILL.md`.
  - [ ] 2:25–2:45 SHA-256 Audit Trail + Commercial Enterprise Impact.
- [ ] **5.7** Submit Devpost (`codegeist2026.devpost.com`):
  - [ ] Kategori: **Apps for Specialized Industries**
  - [ ] Bonus: **Best app with Atlassian MCP**
  - [ ] Lampirkan: Production Installation Link (terverifikasi), Public YouTube URL, Repo/Code link (dengan `SKILL.md`), Screenshots, Write-up Inggris tajam (Problem, How it works, Statutory Accuracy, Runs on Atlassian Zero-Egress Architecture, Challenges, What's next).

**FINAL CHAMPIONSHIP DoD (SYARAT "DONE"):**
- [ ] Production Installation Link aktif, publik, unlicensed, dan sudah dites di proyek bersih.
- [ ] `npm test` 100% PASS (≥30 tests), `forge lint` 0 errors, `permissions.external` kosong (*Runs on Atlassian*).
- [ ] Video demo <3 menit (momen jaw-drop hard-block sebelum menit 1:00) sudah tayang & bisa diputar publik.
- [ ] Devpost submission final terkirim **minimal 6 jam sebelum deadline** (≤ Selasa 22 Des 2026, 21:00 WIB).
