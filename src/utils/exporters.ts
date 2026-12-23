import type {
  AppData,
  KpiDefinition,
  KpiEntry,
  KpiPillar,
  ProjectStatus,
  RagStatus,
  SysEngProject,
  SysEngTask,
} from '../types/kpi';
import { PILLAR_META } from '../types/kpi';
import {
  calculateDoraTier,
  calculateOverallHealth,
  formatKpiValue,
  getKpiStats,
  getLocalDateString,
} from './kpiMath';

function escapeCsvCell(value: string | number | undefined | null): string {
  let str = value === undefined || value === null ? '' : String(value);
  if (typeof value === 'string' && /^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function escapeMarkdownCell(value: string | number | undefined | null): string {
  const str = value === undefined || value === null ? '' : String(value);
  return str.replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
}

/**
 * Exports raw KPI entries to CSV.
 */
export function exportEntriesToCsv(
  kpis: KpiDefinition[],
  entries: KpiEntry[],
  projects: SysEngProject[]
): string {
  const kpiMap = new Map(kpis.map((k) => [k.id, k]));
  const projMap = new Map(projects.map((p) => [p.id, p]));
  const header = ['Date', 'KPI ID', 'KPI Name', 'Pillar', 'Value', 'Unit', 'Target', 'Project', 'Note'];
  const sorted = [...entries].sort((a, b) => b.date.localeCompare(a.date));

  const rows = sorted.map((e) => {
    const kpi = kpiMap.get(e.kpiId);
    const proj = e.projectId ? projMap.get(e.projectId) : undefined;
    return [
      e.date,
      e.kpiId,
      kpi?.name ?? e.kpiId,
      kpi ? PILLAR_META[kpi.pillar].shortLabel : '',
      e.value,
      kpi?.unit ?? '',
      kpi?.target ?? '',
      proj?.name ?? '',
      e.note ?? '',
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  return [header.join(','), ...rows].join('\n');
}

/**
 * Exports current KPI summary scorecard to CSV.
 */
export function exportSummaryToCsv(kpis: KpiDefinition[], entries: KpiEntry[]): string {
  const header = [
    'KPI Name',
    'Pillar',
    'Latest Value',
    'Target',
    'Warning Threshold',
    'Unit',
    'RAG Status',
    'Median (p50)',
    'Delta',
    'Last Logged',
    'Entries Count',
  ];

  const rows = kpis.map((kpi) => {
    const s = getKpiStats(kpi, entries);
    return [
      kpi.name,
      PILLAR_META[kpi.pillar].label,
      s.latest ?? '',
      kpi.target,
      kpi.warningThreshold,
      kpi.unit,
      s.rag.toUpperCase(),
      s.p50 !== null ? Number(s.p50.toFixed(2)) : '',
      s.delta !== null ? Number(s.delta.toFixed(2)) : '',
      s.latestDate ?? '',
      s.count,
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  return [header.join(','), ...rows].join('\n');
}

/**
 * Exports Systems Engineering projects & task counts to CSV.
 */
export function exportProjectsToCsv(projects: SysEngProject[], tasks: SysEngTask[]): string {
  const header = [
    'Project Name',
    'Category',
    'Status',
    'Owner',
    'Progress (%)',
    'Target Date',
    'Budget Hours',
    'Actual Hours',
    'Open Tasks',
    'Completed Tasks',
    'Est. Hours Saved',
  ];

  const rows = projects.map((p) => {
    const pTasks = tasks.filter((t) => t.projectId === p.id);
    const done = pTasks.filter((t) => t.status === 'done').length;
    const open = pTasks.length - done;
    const saved = pTasks.reduce((acc, t) => acc + (t.hoursSavedEstimate || 0), 0);
    return [
      p.name,
      p.category,
      p.status,
      p.owner,
      p.progress,
      p.targetDate,
      p.budgetHours,
      p.actualHours,
      open,
      done,
      saved,
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  return [header.join(','), ...rows].join('\n');
}

export interface MarkdownReportOptions {
  title: string;
  executiveSummary: string;
  pillars: KpiPillar[];
  dateFrom?: string;
  dateTo?: string;
}

/**
 * Generates a formatted Executive Markdown Report for Notion, GitHub, or email.
 */
export function generateMarkdownReport(data: AppData, options: MarkdownReportOptions): string {
  const filteredEntries = data.entries.filter((e) => {
    if (options.dateFrom && e.date < options.dateFrom) return false;
    if (options.dateTo && e.date > options.dateTo) return false;
    return true;
  });

  const filteredKpis = data.kpis.filter((k) => options.pillars.includes(k.pillar));
  const health = calculateOverallHealth(filteredKpis, filteredEntries);
  const dora = calculateDoraTier(data.kpis, filteredEntries);

  const lines: string[] = [];
  lines.push(`# ${options.title}`);
  lines.push(`_Generated: ${getLocalDateString()}_`);
  if (options.dateFrom || options.dateTo) {
    lines.push(`_Reporting Window: ${options.dateFrom || 'Start'} to ${options.dateTo || 'Present'}_`);
  }
  lines.push('');

  if (options.executiveSummary.trim()) {
    lines.push('## Executive Summary');
    lines.push(options.executiveSummary.trim());
    lines.push('');
  }

  lines.push('## Portfolio Health Snapshot');
  lines.push(`- **Overall Health Score:** ${health.score}/100`);
  lines.push(`- **DORA Delivery Tier:** ${dora.tier}`);
  lines.push(`- **KPI RAG Breakdown:** ${health.green} On Target (Green) | ${health.amber} Warning (Amber) | ${health.red} At Risk (Red)`);
  lines.push('');

  lines.push('## KPI Scorecard');
  lines.push('| KPI | Pillar | Latest | Target | Median (p50) | Status |');
  lines.push('| :--- | :--- | :--- | :--- | :--- | :--- |');
  for (const kpi of filteredKpis) {
    const s = getKpiStats(kpi, filteredEntries);
    const statusLabel =
      s.rag === 'green' ? 'GREEN' : s.rag === 'amber' ? 'AMBER' : s.rag === 'red' ? 'RED' : 'NO DATA';
    lines.push(
      `| ${escapeMarkdownCell(kpi.name)} | ${escapeMarkdownCell(PILLAR_META[kpi.pillar].shortLabel)} | ${escapeMarkdownCell(formatKpiValue(s.latest, kpi.unit))} | ${escapeMarkdownCell(formatKpiValue(kpi.target, kpi.unit))} | ${escapeMarkdownCell(formatKpiValue(s.p50, kpi.unit))} | ${statusLabel} |`
    );
  }
  lines.push('');

  lines.push('## Active Systems Engineering Projects');
  lines.push('| Project | Category | Status | Progress | Target Date | Hours (Actual/Budget) |');
  lines.push('| :--- | :--- | :--- | :--- | :--- | :--- |');
  for (const p of data.projects) {
    lines.push(
      `| ${escapeMarkdownCell(p.name)} | ${escapeMarkdownCell(p.category)} | ${escapeMarkdownCell(p.status.toUpperCase())} | ${p.progress}% | ${escapeMarkdownCell(p.targetDate)} | ${p.actualHours}/${p.budgetHours}h |`
    );
  }
  lines.push('');

  return lines.join('\n');
}

function parseCsvRows(csvText: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i++) {
    const ch = csvText[i];

    if (inQuotes) {
      if (ch === '"') {
        if (csvText[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\r' || ch === '\n') {
      if (ch === '\r' && csvText[i + 1] === '\n') {
        i++;
      }
      row.push(cell);
      if (row.some((c) => c.trim() !== '')) {
        rows.push(row);
      }
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    if (row.some((c) => c.trim() !== '')) {
      rows.push(row);
    }
  }

  return rows;
}

function isValidIsoDate(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

function generateImportId(index: number): string {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return `imp-${globalThis.crypto.randomUUID()}`;
  }
  return `imp-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Parses an RFC-4180 CSV string into KpiEntry objects matched by KPI ID or Name.
 */
export function parseCsvImport(
  csvText: string,
  kpis: KpiDefinition[]
): { entries: KpiEntry[]; skipped: number } {
  const rows = parseCsvRows(csvText);
  if (rows.length < 2) return { entries: [], skipped: 0 };

  const headers = rows[0].map((h) => h.trim().toLowerCase());
  const dateIdx = headers.findIndex((h) => h.includes('date'));
  const valIdx = headers.findIndex((h) => h === 'value' || h.includes('actual'));
  const kpiIdx = headers.findIndex((h) => h.includes('kpi') || h.includes('metric') || h.includes('name'));
  const noteIdx = headers.findIndex((h) => h.includes('note'));

  if (dateIdx === -1 || valIdx === -1 || kpiIdx === -1) {
    return { entries: [], skipped: rows.length - 1 };
  }

  const entries: KpiEntry[] = [];
  let skipped = 0;

  for (let i = 1; i < rows.length; i++) {
    const cols = rows[i].map((c) => c.trim());
    const rawKpi = cols[kpiIdx] ?? '';
    const rawValStr = cols[valIdx] ?? '';
    const rawVal = Number(rawValStr);
    const rawDate = cols[dateIdx] ?? '';

    const matchedKpi = kpis.find(
      (k) => k.id.toLowerCase() === rawKpi.toLowerCase() || k.name.toLowerCase() === rawKpi.toLowerCase()
    );

    if (!matchedKpi || rawValStr === '' || !Number.isFinite(rawVal) || !isValidIsoDate(rawDate)) {
      skipped++;
      continue;
    }

    const noteVal = noteIdx !== -1 ? cols[noteIdx] : '';
    entries.push({
      id: generateImportId(i),
      kpiId: matchedKpi.id,
      value: rawVal,
      date: rawDate,
      note: noteVal || undefined,
      createdAt: new Date().toISOString(),
    });
  }

  return { entries, skipped };
}

/**
 * Triggers a browser file download.
 */
export function downloadFile(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export interface DashboardExportFilter {
  pillar?: 'all' | KpiPillar;
  rag?: 'all' | RagStatus;
  projectStatus?: 'all' | ProjectStatus;
}

function escapeHtml(value: string | number | undefined | null): string {
  const str = value === undefined || value === null ? '' : String(value);
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function filterDashboardItems(data: AppData, filters: DashboardExportFilter = {}) {
  const pillar = filters.pillar ?? 'all';
  const rag = filters.rag ?? 'all';
  const projectStatus = filters.projectStatus ?? 'all';

  const kpis = data.kpis
    .map((kpi) => ({ kpi, stats: getKpiStats(kpi, data.entries) }))
    .filter(({ kpi, stats }) => {
      if (pillar !== 'all' && kpi.pillar !== pillar) return false;
      if (rag !== 'all' && stats.rag !== rag) return false;
      return true;
    });

  const projects = data.projects.filter(
    (p) => projectStatus === 'all' || p.status === projectStatus
  );

  return { kpis, projects };
}

/**
 * Generates a concise plain-text / Markdown status summary for pasting into Teams, Slack, or email.
 */
export function generateShareableStatusText(
  data: AppData,
  filters: DashboardExportFilter = {}
): string {
  const dateStr = getLocalDateString();
  const health = calculateOverallHealth(data.kpis, data.entries);
  const dora = calculateDoraTier(data.kpis, data.entries);
  const { kpis, projects } = filterDashboardItems(data, filters);

  const totalTasks = data.tasks.length;
  const doneTasks = data.tasks.filter((t) => t.status === 'done').length;

  const lines: string[] = [
    `SysEng KPI Studio — Status Snapshot (${dateStr})`,
    `Health Score: ${health.score}/100 (${health.green} Green, ${health.amber} Amber, ${health.red} Red) | DORA Tier: ${dora.tier}`,
    `Projects: ${projects.length} shown | Tasks Completed: ${doneTasks}/${totalTasks}`,
    '',
    'KPI Status:',
  ];

  for (const { kpi, stats } of kpis) {
    const ragLabel = stats.rag === 'none' ? 'NO DATA' : stats.rag.toUpperCase();
    lines.push(
      `- [${ragLabel}] ${kpi.name}: ${formatKpiValue(stats.latest, kpi.unit)} (Target: ${formatKpiValue(kpi.target, kpi.unit)})`
    );
  }

  lines.push('', 'Project Status:');
  for (const p of projects) {
    const pTasks = data.tasks.filter((t) => t.projectId === p.id);
    const pDone = pTasks.filter((t) => t.status === 'done').length;
    lines.push(
      `- [${p.status.toUpperCase()}] ${p.name} — ${p.progress}% (${pDone}/${pTasks.length} tasks, ${p.actualHours}/${p.budgetHours}h, Due ${p.targetDate})`
    );
  }

  return lines.join('\n');
}

/**
 * Generates a self-contained HTML snapshot of the Detailed Status Dashboard for offline sharing.
 */
export function generateDashboardHtmlSnapshot(
  data: AppData,
  filters: DashboardExportFilter = {}
): string {
  const dateStr = getLocalDateString();
  const health = calculateOverallHealth(data.kpis, data.entries);
  const dora = calculateDoraTier(data.kpis, data.entries);
  const { kpis, projects } = filterDashboardItems(data, filters);

  const totalTasks = data.tasks.length;
  const doneTasks = data.tasks.filter((t) => t.status === 'done').length;
  const totalBudget = projects.reduce((acc, p) => acc + p.budgetHours, 0);
  const totalActual = projects.reduce((acc, p) => acc + p.actualHours, 0);

  const ragColors: Record<RagStatus, string> = {
    green: 'background:#065f46;color:#a7f3d0;',
    amber: 'background:#78350f;color:#fde68a;',
    red: 'background:#881337;color:#fecdd3;',
    none: 'background:#334155;color:#cbd5e1;',
  };
  const projColors: Record<ProjectStatus, string> = {
    'on-track': 'background:#065f46;color:#a7f3d0;',
    'at-risk': 'background:#78350f;color:#fde68a;',
    delayed: 'background:#881337;color:#fecdd3;',
    completed: 'background:#312e81;color:#c7d2fe;',
  };

  const kpiRows = kpis
    .map(({ kpi, stats }) => {
      const ragText = stats.rag === 'none' ? 'NO DATA' : stats.rag.toUpperCase();
      const deltaStr =
        stats.delta !== null
          ? `${stats.delta >= 0 ? '+' : ''}${Number(stats.delta.toFixed(2))}`
          : '—';
      return `<tr>
        <td><strong>${escapeHtml(kpi.name)}</strong><div class="sub">${escapeHtml(PILLAR_META[kpi.pillar].shortLabel)}</div></td>
        <td><strong>${escapeHtml(formatKpiValue(stats.latest, kpi.unit))}</strong></td>
        <td>${escapeHtml(formatKpiValue(kpi.target, kpi.unit))}</td>
        <td>${escapeHtml(formatKpiValue(stats.p50, kpi.unit))}</td>
        <td>${escapeHtml(deltaStr)}</td>
        <td><span class="pill" style="${ragColors[stats.rag]}">${ragText}</span></td>
        <td>${escapeHtml(stats.latestDate ?? '—')}</td>
      </tr>`;
    })
    .join('\n');

  const projectCards = projects
    .map((p) => {
      const pTasks = data.tasks.filter((t) => t.projectId === p.id);
      const pDone = pTasks.filter((t) => t.status === 'done').length;
      const pBlocked = pTasks.filter((t) => t.status === 'blocked').length;
      const savedHrs = pTasks
        .filter((t) => t.status === 'done')
        .reduce((acc, t) => acc + (t.hoursSavedEstimate || 0), 0);
      return `<div class="card">
        <div class="card-head">
          <div>
            <div class="sub">${escapeHtml(p.category)} · Owner: ${escapeHtml(p.owner)}</div>
            <h3>${escapeHtml(p.name)}</h3>
          </div>
          <span class="pill" style="${projColors[p.status]}">${escapeHtml(p.status.replace('-', ' ').toUpperCase())}</span>
        </div>
        <p class="desc">${escapeHtml(p.description)}</p>
        <div class="bar-wrap"><div class="bar" style="width:${Math.min(100, Math.max(0, p.progress))}%"></div></div>
        <div class="meta">
          <span>Progress: <strong>${p.progress}%</strong></span>
          <span>Tasks: <strong>${pDone}/${pTasks.length}</strong>${pBlocked > 0 ? ` (${pBlocked} blocked)` : ''}</span>
          <span>Hours: <strong>${p.actualHours}/${p.budgetHours}h</strong></span>
          <span>Due: <strong>${escapeHtml(p.targetDate)}</strong></span>
          ${savedHrs > 0 ? `<span>Saved: <strong>+${savedHrs}h</strong></span>` : ''}
        </div>
      </div>`;
    })
    .join('\n');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>SysEng KPI Studio — Status Dashboard (${escapeHtml(dateStr)})</title>
<style>
  body{margin:0;padding:32px;background:#020617;color:#e2e8f0;font-family:Inter,system-ui,-apple-system,sans-serif;line-height:1.5}
  .wrap{max-width:1120px;margin:0 auto}
  h1{margin:0;font-size:24px;color:#fff}
  h2{margin:28px 0 12px;font-size:16px;text-transform:uppercase;letter-spacing:.06em;color:#94a3b8}
  h3{margin:4px 0 0;font-size:16px;color:#fff}
  .sub{font-size:12px;color:#94a3b8}
  .desc{font-size:13px;color:#cbd5e1;margin:8px 0 12px}
  .stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:14px;margin-top:18px}
  .stat,.card{background:#0f172a;border:1px solid #1e293b;border-radius:12px;padding:16px}
  .stat-val{font-size:26px;font-weight:700;color:#fff;margin-top:4px}
  table{width:100%;border-collapse:collapse;background:#0f172a;border:1px solid #1e293b;border-radius:12px;overflow:hidden;font-size:13px}
  th,td{padding:10px 14px;text-align:left;border-bottom:1px solid #1e293b}
  th{background:#020617;color:#94a3b8;font-size:11px;text-transform:uppercase;letter-spacing:.05em}
  .pill{display:inline-block;padding:2px 9px;border-radius:999px;font-size:11px;font-weight:600}
  .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:14px}
  .card-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px}
  .bar-wrap{height:7px;background:#1e293b;border-radius:999px;overflow:hidden;margin-bottom:10px}
  .bar{height:100%;background:#6366f1}
  .meta{display:flex;flex-wrap:wrap;gap:12px;font-size:12px;color:#94a3b8}
  @media print{body{background:#fff;color:#0f172a;padding:0}.stat,.card,table{background:#fff;border-color:#cbd5e1}th{background:#f8fafc;color:#334155}h1,h3,.stat-val,td strong{color:#0f172a}}
</style>
</head>
<body>
  <div class="wrap">
    <div style="display:flex;justify-content:space-between;align-items:baseline;flex-wrap:wrap;gap:8px">
      <h1>SysEng KPI Studio — Detailed Status Dashboard</h1>
      <span class="sub">Snapshot generated ${escapeHtml(dateStr)}</span>
    </div>
    <div class="stats">
      <div class="stat"><div class="sub">PORTFOLIO HEALTH</div><div class="stat-val">${health.score} / 100</div><div class="sub">${health.green} Green · ${health.amber} Amber · ${health.red} Red</div></div>
      <div class="stat"><div class="sub">DORA DELIVERY TIER</div><div class="stat-val">${escapeHtml(dora.tier)}</div><div class="sub">DF: ${escapeHtml(formatKpiValue(dora.dfValue, '/wk'))} · MTTR: ${escapeHtml(formatKpiValue(dora.mttrValue, 'min'))}</div></div>
      <div class="stat"><div class="sub">PROJECTS & TASKS</div><div class="stat-val">${projects.length} Projects</div><div class="sub">${doneTasks}/${totalTasks} tasks completed</div></div>
      <div class="stat"><div class="sub">HOURS UTILIZATION</div><div class="stat-val">${totalActual} / ${totalBudget}h</div><div class="sub">${totalBudget > 0 ? Math.round((totalActual / totalBudget) * 100) : 0}% of budgeted hours</div></div>
    </div>
    <h2>KPI Status Matrix (${kpis.length})</h2>
    <table>
      <thead><tr><th>KPI</th><th>Latest</th><th>Target</th><th>p50</th><th>Delta</th><th>Status</th><th>Last Logged</th></tr></thead>
      <tbody>${kpiRows || '<tr><td colspan="7" class="sub">No KPIs match the active filter.</td></tr>'}</tbody>
    </table>
    <h2>Projects & Tasks Status (${projects.length})</h2>
    <div class="grid">${projectCards || '<div class="card sub">No projects match the active filter.</div>'}</div>
  </div>
</body>
</html>`;
}
