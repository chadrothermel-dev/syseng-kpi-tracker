import type { AppData, KpiDefinition, KpiEntry, KpiPillar, SysEngProject, SysEngTask } from '../types/kpi';
import { PILLAR_META } from '../types/kpi';
import { calculateDoraTier, calculateOverallHealth, formatKpiValue, getKpiStats } from './kpiMath';

function escapeCsvCell(value: string | number | undefined | null): string {
  const str = value === undefined || value === null ? '' : String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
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
  lines.push(`_Generated: ${new Date().toISOString().slice(0, 10)}_`);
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
      `| ${kpi.name} | ${PILLAR_META[kpi.pillar].shortLabel} | ${formatKpiValue(s.latest, kpi.unit)} | ${formatKpiValue(kpi.target, kpi.unit)} | ${formatKpiValue(s.p50, kpi.unit)} | ${statusLabel} |`
    );
  }
  lines.push('');

  lines.push('## Active Systems Engineering Projects');
  lines.push('| Project | Category | Status | Progress | Target Date | Hours (Actual/Budget) |');
  lines.push('| :--- | :--- | :--- | :--- | :--- | :--- |');
  for (const p of data.projects) {
    lines.push(
      `| ${p.name} | ${p.category} | ${p.status.toUpperCase()} | ${p.progress}% | ${p.targetDate} | ${p.actualHours}/${p.budgetHours}h |`
    );
  }
  lines.push('');

  return lines.join('\n');
}

/**
 * Parses a CSV string into KpiEntry objects matched by KPI ID or Name.
 */
export function parseCsvImport(
  csvText: string,
  kpis: KpiDefinition[]
): { entries: KpiEntry[]; skipped: number } {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return { entries: [], skipped: 0 };

  const headers = lines[0].split(',').map((h) => h.trim().toLowerCase().replace(/^"|"$/g, ''));
  const dateIdx = headers.findIndex((h) => h.includes('date'));
  const valIdx = headers.findIndex((h) => h === 'value' || h.includes('actual'));
  const kpiIdx = headers.findIndex((h) => h.includes('kpi') || h.includes('metric') || h.includes('name'));
  const noteIdx = headers.findIndex((h) => h.includes('note'));

  if (dateIdx === -1 || valIdx === -1 || kpiIdx === -1) {
    return { entries: [], skipped: lines.length - 1 };
  }

  const entries: KpiEntry[] = [];
  let skipped = 0;

  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
    const rawKpi = cols[kpiIdx] ?? '';
    const rawVal = Number(cols[valIdx]);
    const rawDate = cols[dateIdx] ?? '';

    const matchedKpi = kpis.find(
      (k) => k.id.toLowerCase() === rawKpi.toLowerCase() || k.name.toLowerCase() === rawKpi.toLowerCase()
    );

    if (!matchedKpi || Number.isNaN(rawVal) || !/^\d{4}-\d{2}-\d{2}$/.test(rawDate)) {
      skipped++;
      continue;
    }

    entries.push({
      id: `imp-${Date.now()}-${i}`,
      kpiId: matchedKpi.id,
      value: rawVal,
      date: rawDate,
      note: noteIdx !== -1 ? cols[noteIdx] || undefined : undefined,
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
