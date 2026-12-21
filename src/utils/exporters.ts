import type { AppData, KpiDefinition, KpiEntry, KpiPillar, SysEngProject, SysEngTask } from '../types/kpi';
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
