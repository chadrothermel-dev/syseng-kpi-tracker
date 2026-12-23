# SysEng KPI Studio

A professional, local-first **Systems Engineering & Project KPI Tracker** built for infrastructure engineers, SREs, and technical leads. Track **DORA**, **SRE**, **ITIL/Security**, and **Project Delivery** metrics in one clean dashboard — hosted free on GitHub Pages, runnable locally via `git clone`, or installable as a native **Windows `.exe`** application.

- **Live Web App (GitHub Pages):** https://chadrothermel-dev.github.io/syseng-kpi-tracker/
- **Process & Architecture Docs:** [docs/PROCESS.md](docs/PROCESS.md)

---

## Interface Screenshots

### Overview Dashboard
![Overview Dashboard](docs/screenshots/01-overview.png)

### KPIs & Historical Trends
![KPIs & Historical Trends](docs/screenshots/02-kpis-trends.png)

### Projects & Systems Engineering Tasks
![Projects & Tasks](docs/screenshots/03-projects-tasks.png)

### Executive Reports & Exports
![Executive Reports & Exports](docs/screenshots/04-reports-export.png)

---

## Key Features

- **4-Pillar Systems Engineering Framework + Custom KPIs**
  - **DORA & Delivery:** Deployment Frequency, Lead Time for Changes, Change Failure Rate, MTTR (with automatic **Elite / High / Medium / Low** tier classification).
  - **SRE & Reliability:** Core Infra Availability, SLO Error Budget Remaining, Actionable Alert Ratio.
  - **ITIL & Security Ops:** Patch & CIS Compliance, Incident SLA Compliance, Automation Toil Hours Saved.
  - **Project & Portfolio:** Milestone On-Time Delivery, Sprint Planned-to-Done Ratio.
  - Create **unlimited custom KPIs** with custom units, targets, warning thresholds, and direction (`higher-better` or `lower-better`).
- **Low-Friction Data Entry**
  - **Quick Log (`N` key):** Log a single KPI observation with optional project link and context note in seconds.
  - **Weekly Check-In Grid:** Spreadsheet-style inline table to update multiple KPIs at once with live RAG status previews.
  - **CSV Bulk Import:** Import historical KPI rows from CSV (`Date, KPI Name, Value, Note`).
- **Built-in Executive & Operational Dashboards**
  - Portfolio Health Score (0–100) and Red/Amber/Green (RAG) distribution.
  - Interactive trend charts with Target reference lines and **median (p50)** statistics.
  - Pillar attainment breakdown and **Attention Needed** panel for at-risk KPIs and projects.
- **Projects & Tasks Tracker**
  - Track infrastructure initiatives, budget vs. actual hours, milestone progress, task statuses, and estimated automation hours saved.
- **Professional Reporting & Exports**
  - **Print / Save as PDF** with clean print stylesheet.
  - **Markdown (`.md`)** executive report export (ready for Notion, GitHub, or email).
  - **CSV exports** for KPI Scorecard, Raw Observations, and Projects & ROI.
  - **JSON Backup & Restore** to move data seamlessly between the web app and Windows desktop app.

---

## How to Use

### Option 1: Use Online (Zero Install)
Open **https://chadrothermel-dev.github.io/syseng-kpi-tracker/**. Your data is saved locally in your browser (`localStorage`). Sample 8-week Systems Engineering data is preloaded so you can explore immediately, and you can clear it anytime under **Import & Backup → Clear Entries & Projects**.

### Option 2: Install on Windows (`.exe` + Local SQLite Database)
1. Go to the [Releases](https://github.com/chadrothermel-dev/syseng-kpi-tracker/releases) page in this repository.
2. Download either:
   - `SysEng.KPI.Studio.Setup.x.y.z.exe` (Windows NSIS installer with Start Menu & Desktop shortcuts), or
   - `SysEng.KPI.Studio.x.y.z.exe` (Portable executable — no install required).
3. **Storage:** Unlike the web version (which uses browser `localStorage`), the Windows desktop app stores all KPIs, observations, projects, and tasks in a local **SQLite** database at `%APPDATA%\SysEng KPI Studio\syseng-kpi.db`.

> **Note — Windows SmartScreen Prompt (Safe to Allow):**
> SysEng KPI Studio is 100% open-source, built directly from this repository via GitHub Actions, and stores all data locally on your machine with no telemetry or external network calls. Because the public GitHub Release executable is not signed with a paid Certificate Authority (CA) certificate, Windows Defender SmartScreen will display a **"Windows protected your PC"** prompt the first time you run the installer or portable `.exe`.
>
> To allow and run it:
> 1. Click **More info**
> 2. Click **Run anyway**
>
> ![Windows SmartScreen Prompt — Click More info then Run anyway](docs/screenshots/windows-smartscreen-prompt.jpg)

#### Windows Code Signing (Removing SmartScreen / Publisher Warnings)
- **Automated CI Signing:** Add `WIN_CSC_LINK` (base64-encoded `.pfx` from a trusted CA or Azure Trusted Signing) and `WIN_CSC_KEY_PASSWORD` to your repository's GitHub Actions secrets. The `Build Windows Executable` workflow will sign both `.exe` files automatically.
- **Local Self-Signed Trust (Your Workstation):** After building locally with `npm run dist:win`, run:
  ```powershell
  .\scripts\sign-windows.ps1 -TrustLocally
  ```
  This creates a local Code Signing certificate, installs it into your `CurrentUser\Root` and `CurrentUser\TrustedPublisher` stores, and signs the executables in `release\`.

### Option 3: Run Locally from Source
```bash
git clone https://github.com/chadrothermel-dev/syseng-kpi-tracker.git
cd syseng-kpi-tracker
npm install
npm run dev
```

To build the Windows `.exe` locally on Windows:
```bash
npm run dist:win
```
Installers and portable executables will be generated in `release/`.

### Option 4: Deploy as a Container (Docker / GHCR)
Run the prebuilt multi-arch (`linux/amd64`, `linux/arm64`) image from GitHub Container Registry:
```bash
docker run -d --name syseng-kpi-studio -p 8080:80 ghcr.io/chadrothermel-dev/syseng-kpi-tracker:latest
```
Or build and run locally with Docker Compose:
```bash
docker compose up -d --build
```
Then open **http://localhost:8080**.

---

## Keyboard Shortcuts

- `N` — Open **Quick Log KPI Entry** modal from anywhere (outside text inputs).

---

## Latest Changes

### v1.3.0 — 2026-12-23
- **Detailed Status Dashboard (`StatusDashboard.tsx`):** Added a dedicated **Status Dashboard** view combining Portfolio Health, DORA Delivery Tier, Project Completion & Hours Utilization charts, a full KPI Status Matrix (latest, target, p50, delta, attainment %, RAG status), and a detailed Projects & Tasks breakdown (including open/blocked tasks) with pillar, RAG, and project status filters.
- **One-Click Dashboard Export & Sharing:** Added **Copy Share Summary** (clipboard-ready brief for Teams/Slack/email), **Export HTML Dashboard** (self-contained offline `.html` snapshot), **Print / PDF**, **Markdown (`.md`)**, and **CSV (`.csv`)** directly on the Status Dashboard.

### v1.2.0 — 2026-12-21
- **Full KPI, Project & Task Editing + Safe Confirmations:** Added Edit and Delete KPI (removing associated entries with inline two-step confirmation), Edit Project (including `actualHours`), Edit Task, and inline two-step confirmations for Delete Project, Load Sample Demo Data, and Clear Entries & Projects.
- **RFC-4180 CSV & Export Hardening:** Upgraded CSV import (`parseCsvImport`) to support quoted commas, escaped `""` quotes, CRLF/multiline cells, calendar date validation, empty-cell rejection, and collision-free UUIDs; added CSV formula-injection neutralization, Markdown table pipe/newline escaping, and local-date report stamps.
- **KPI Math & Storage Resilience:** Fixed `getKpiStats` attainment edge cases for `target <= 0`, normalized missing `projects`/`tasks` arrays on JSON/storage load, serialized Electron SQLite operations through a promise queue, made DB persistence atomic (`.tmp` + rename) with corruption backup, and restricted `shell.openExternal` to `http:`/`https:` URLs.
- **Accessibility, Code Splitting & Lint/CI:** Added shared accessible `Modal` (`role="dialog"`, `aria-modal`, `Escape`/backdrop close), semantic `<button>` triggers in Overview Dashboard, empty filter states in KPI Explorer, `React.lazy` + `Suspense` tab splitting with `manualChunks` (`recharts`, `icons`) keeping all chunks under 500 kB, zero `oxlint` warnings, 12/12 Vitest unit tests passing, and `npm run lint` in the Windows CI workflow.

### v1.1.1 — 2026-12-18
- **Container Deployment Support:** Added multi-stage `Dockerfile` (Node 22 → `nginx:1.27-alpine`), `docker/nginx.conf`, `.dockerignore`, `docker-compose.yml`, and `.github/workflows/build-container.yml` to publish multi-arch (`linux/amd64`, `linux/arm64`) images to `ghcr.io/chadrothermel-dev/syseng-kpi-tracker`.

### v1.1.0 — 2026-12-18
- **Local SQLite Database for Windows Desktop App:** Added `sql.js` + Electron IPC bridge (`electron/db.cjs`, `electron/preload.cjs`) so the Windows installer/portable app stores all data in `%APPDATA%\SysEng KPI Studio\syseng-kpi.db` instead of browser `localStorage`. The GitHub Pages web app remains unchanged and continues using `localStorage`.
- **Windows Code Signing Support:** Added `CSC_LINK` / `CSC_KEY_PASSWORD` support in GitHub Actions and created `scripts/sign-windows.ps1` for local Authenticode signing and certificate trust.
- **Windows SmartScreen Guide:** Added a safety notice and visual walkthrough screenshot (`docs/screenshots/windows-smartscreen-prompt.jpg`) in `README.md` for allowing the unsigned public release `.exe` in Windows.

### v1.0.1 — 2026-12-18
- Added live interface screenshots to `README.md` under `docs/screenshots/` (Overview Dashboard, KPIs & Trends, Projects & Tasks, Executive Reports & Exports).
- Fixed `dist:win` script (`--publish never`) so `electron-builder` does not fail on tag-triggered GitHub Actions builds before `action-gh-release` attaches the `.exe` files.

### v1.0.0 — 2026-12-18
- **Initial Release of SysEng KPI Studio**
  - Implemented 4-pillar KPI engine (DORA, SRE, ITIL/Security, Project Delivery) with RAG evaluation, p50 median stats, and automatic DORA tiering.
  - Added Overview Dashboard, KPIs & Trends Explorer (with custom KPI creation), Weekly Check-In Grid, and Projects & Tasks tracker.
  - Built Executive Report Builder with Print/PDF, Markdown (`.md`), CSV (Scorecard, Raw Entries, Projects), and JSON Backup/Restore + CSV Import.
  - Added Electron + `electron-builder` packaging for Windows NSIS Installer and Portable `.exe`.
  - Configured GitHub Actions workflows for automated GitHub Pages deployment and Windows `.exe` builds.
