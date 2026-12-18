# Design & Creation Process — SysEng KPI Studio

This document captures the research, product benchmarking, architectural decisions, and implementation workflow used to build **SysEng KPI Studio**.

---

## 1. Deep Research: Systems Engineering KPI Frameworks

A single metric never tells the full story of infrastructure and systems engineering work. To avoid vanity metrics and Goodhart's Law (where optimizing one number degrades overall quality), we synthesized four complementary industry frameworks:

1. **DORA (DevOps Research & Assessment)**
   - **Deployment Frequency (DF)** — throughput of production infrastructure/code changes.
   - **Lead Time for Changes (LT)** — time from commit/approval to production.
   - **Change Failure Rate (CFR)** — percentage of changes causing rollbacks, hotfixes, or degradation.
   - **Mean Time to Restore (MTTR)** — recovery speed after P1/P2 incidents.
   - *Design choice:* Automatically classify the user's logged DORA metrics into **Elite / High / Medium / Low** tiers.

2. **SRE (Site Reliability Engineering)**
   - Core Infrastructure Availability (%), SLO Error Budget Remaining (%), and Actionable Alert Ratio (%) to track signal-to-noise.
   - *Design choice:* Surface **median (p50)** alongside averages so outlier incidents do not distort trend interpretation.

3. **ITIL & Security Operations**
   - Patch & CIS Baseline Compliance (%), Incident SLA Compliance (%), and **Automation Toil Hours Saved** (quantifying engineering ROI).

4. **Project & Portfolio Delivery**
   - Milestone On-Time Delivery (%), Sprint Planned-to-Done Ratio (%), plus direct project tracking (budget vs. actual hours, progress %, task status, and estimated hours saved).

---

## 2. Competitive Product Benchmarking

We analyzed four leading platforms to extract the highest-value UX and reporting patterns:

| Platform | Core Strength | Feature Adopted in SysEng KPI Studio |
| :--- | :--- | :--- |
| **Jellyfish** | Executive alignment & investment ROI | Portfolio Health Score (0–100), Automation/Toil ROI tracking, and Executive Report Builder. |
| **LinearB** | DORA metrics & developer workflow | Automatic DORA tier classification (Elite/High/Medium/Low) and bottleneck/at-risk highlighting. |
| **Grafana** | Real-time telemetry & threshold alerting | Target reference lines on trend charts, Red/Amber/Green (RAG) status badges, and Attention Needed panel. |
| **Power BI** | Custom modeling & cross-team exports | Custom KPI definitions (unit, direction, target, warning threshold) and Excel/BI-ready CSV exports. |

---

## 3. Architecture & Distribution Decisions

- **Local-First, Zero-Backend Web App:** Built with React, TypeScript, Vite, Tailwind CSS, and Recharts. All data persists in `localStorage` (`syseng_kpi_studio_v1`) with full JSON backup/restore and CSV import/export. This allows **100% free static hosting on GitHub Pages** with zero server costs and complete data privacy.
- **Low-Friction Data Entry:**
  - **Quick Log Modal (`N` shortcut)** for 3-second single-entry logging.
  - **Weekly Check-In Grid** for spreadsheet-style inline entry across all KPIs in one pass.
  - **CSV Bulk Import** for historical data.
- **Dual Web + Windows Desktop Packaging:**
  - `vite.config.ts` reads `VITE_BASE_PATH` so the exact same codebase builds for GitHub Pages (`/syseng-kpi-tracker/`) and Electron (`./`).
  - `electron/main.cjs` + `electron-builder` package both a **Windows NSIS Installer (`Setup.exe`)** and a **Portable `.exe`**.

---

## 4. CI/CD & Automation (GitHub Actions)

1. **`.github/workflows/deploy-pages.yml`**: Runs `oxlint`, `vitest run`, and `npm run build:pages` on every push to `main`, then deploys `dist/` to GitHub Pages.
2. **`.github/workflows/build-windows.yml`**: Runs on `windows-latest` on version tags (`v*`) or manual dispatch, executes unit tests, builds the Windows `.exe` installer and portable executable via `electron-builder`, uploads workflow artifacts, and attaches executables to GitHub Releases.

---

## 5. Verification

- Unit tests (`vitest`) validate RAG threshold evaluation (both higher-is-better and lower-is-better), median (p50) math, DORA tier classification, CSV/Markdown export formatting, and CSV import parsing.
- Production builds are verified for both `build:pages` and `build:electron` (`dist:win`).
