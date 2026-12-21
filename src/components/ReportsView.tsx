import { useMemo, useState } from 'react';
import { Download, FileSpreadsheet, FileText, Printer } from 'lucide-react';
import type { AppData, KpiPillar } from '../types/kpi';
import { PILLAR_META } from '../types/kpi';
import {
  downloadFile,
  exportEntriesToCsv,
  exportProjectsToCsv,
  exportSummaryToCsv,
  generateMarkdownReport,
} from '../utils/exporters';
import {
  calculateDoraTier,
  calculateOverallHealth,
  formatKpiValue,
  getKpiStats,
} from '../utils/kpiMath';
import { DoraTierBadge, RagBadge } from './RagBadge';

interface ReportsViewProps {
  data: AppData;
}

export function ReportsView({ data }: ReportsViewProps) {
  const [title, setTitle] = useState('Systems Engineering & Infrastructure KPI Report');
  const [summary, setSummary] = useState(
    'Executive summary of systems engineering KPIs, reliability targets, and project delivery.'
  );
  const [selectedPillars, setSelectedPillars] = useState<KpiPillar[]>([
    'dora',
    'sre',
    'itil',
    'project',
  ]);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const togglePillar = (pillar: KpiPillar) => {
    setSelectedPillars((prev) =>
      prev.includes(pillar) ? prev.filter((p) => p !== pillar) : [...prev, pillar]
    );
  };

  const filteredEntries = useMemo(() => {
    return data.entries.filter((e) => {
      if (dateFrom && e.date < dateFrom) return false;
      if (dateTo && e.date > dateTo) return false;
      return true;
    });
  }, [data.entries, dateFrom, dateTo]);

  const filteredKpis = useMemo(
    () => data.kpis.filter((k) => selectedPillars.includes(k.pillar)),
    [data.kpis, selectedPillars]
  );

  const health = useMemo(
    () => calculateOverallHealth(filteredKpis, filteredEntries),
    [filteredKpis, filteredEntries]
  );

  const dora = useMemo(
    () => calculateDoraTier(data.kpis, filteredEntries),
    [data.kpis, filteredEntries]
  );

  const [stamp] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  });

  const handleExportMarkdown = () => {
    const md = generateMarkdownReport(data, {
      title,
      executiveSummary: summary,
      pillars: selectedPillars,
      dateFrom: dateFrom || undefined,
      dateTo: dateTo || undefined,
    });
    downloadFile(md, `syseng-kpi-report-${stamp}.md`, 'text/markdown;charset=utf-8');
  };

  return (
    <div className="space-y-6">
      {/* Controls (hidden when printing) */}
      <div className="no-print space-y-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">
              Executive Reports & Exports
            </h1>
            <p className="text-sm text-slate-400">
              Customize your reporting window and export to PDF, Markdown, or Excel-ready CSV.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
            >
              <Printer className="h-4 w-4" />
              Print / Save PDF
            </button>
            <button
              onClick={handleExportMarkdown}
              disabled={selectedPillars.length === 0}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <FileText className="h-4 w-4 text-indigo-400" />
              Export Markdown
            </button>
          </div>
        </div>

        {/* CSV Quick Exports */}
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/70 p-4">
          <span className="mr-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
            CSV / BI Exports:
          </span>
          <button
            onClick={() =>
              downloadFile(
                exportSummaryToCsv(filteredKpis, filteredEntries),
                `syseng-kpi-summary-${stamp}.csv`,
                'text/csv;charset=utf-8'
              )
            }
            disabled={selectedPillars.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-indigo-500/50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-400" />
            KPI Scorecard (.csv)
          </button>
          <button
            onClick={() =>
              downloadFile(
                exportEntriesToCsv(filteredKpis, filteredEntries, data.projects),
                `syseng-kpi-entries-${stamp}.csv`,
                'text/csv;charset=utf-8'
              )
            }
            disabled={selectedPillars.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-indigo-500/50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5 text-sky-400" />
            Raw Observations (.csv)
          </button>
          <button
            onClick={() =>
              downloadFile(
                exportProjectsToCsv(data.projects, data.tasks),
                `syseng-projects-${stamp}.csv`,
                'text/csv;charset=utf-8'
              )
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-indigo-500/50"
          >
            <Download className="h-3.5 w-3.5 text-amber-400" />
            Projects & ROI (.csv)
          </button>
        </div>

        {/* Report Builder Config */}
        <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-800 bg-slate-900/70 p-4 md:grid-cols-2">
          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Report Title</label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">From Date</label>
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">To Date</label>
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                />
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Executive Summary Note
              </label>
              <textarea
                rows={3}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-slate-400">Pillars:</span>
              {(['dora', 'sre', 'itil', 'project'] as KpiPillar[]).map((p) => {
                const active = selectedPillars.includes(p);
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => togglePillar(p)}
                    className={`rounded-md border px-2.5 py-1 text-xs font-medium transition ${
                      active
                        ? 'border-indigo-500 bg-indigo-500/20 text-indigo-200'
                        : 'border-slate-700 bg-slate-950 text-slate-400'
                    }`}
                  >
                    {PILLAR_META[p].shortLabel}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Live Printable Report Preview */}
      <div className="print-container rounded-xl border border-slate-800 bg-slate-900 p-6 md:p-8">
        <div className="border-b border-slate-800 pb-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-bold text-white">{title}</h2>
            <span className="text-xs text-slate-400">Generated {stamp}</span>
          </div>
          {(dateFrom || dateTo) && (
            <p className="mt-1 text-xs text-slate-400">
              Window: {dateFrom || 'Start'} to {dateTo || 'Present'}
            </p>
          )}
          {summary.trim() && <p className="mt-3 text-sm text-slate-300">{summary}</p>}
        </div>

        <div className="my-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-4">
            <div className="text-xs text-slate-400">Overall Health Score</div>
            <div className="mt-1 text-2xl font-bold text-white">{health.score} / 100</div>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-4">
            <div className="text-xs text-slate-400">DORA Delivery Tier</div>
            <div className="mt-1.5">
              <DoraTierBadge tier={dora.tier} />
            </div>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-4">
            <div className="text-xs text-slate-400">RAG Distribution</div>
            <div className="mt-1 text-sm font-medium text-slate-200">
              {health.green} Green · {health.amber} Amber · {health.red} Red
            </div>
          </div>
        </div>

        <h3 className="mb-2 text-sm font-semibold uppercase tracking-wider text-slate-300">
          KPI Scorecard
        </h3>
        <div className="overflow-x-auto rounded-lg border border-slate-800">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950 text-slate-400">
              <tr>
                <th className="px-3 py-2.5">Metric</th>
                <th className="px-3 py-2.5">Pillar</th>
                <th className="px-3 py-2.5">Latest</th>
                <th className="px-3 py-2.5">Target</th>
                <th className="px-3 py-2.5">Median (p50)</th>
                <th className="px-3 py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {filteredKpis.map((kpi) => {
                const s = getKpiStats(kpi, filteredEntries);
                return (
                  <tr key={kpi.id}>
                    <td className="px-3 py-2 font-medium text-white">{kpi.name}</td>
                    <td className="px-3 py-2 text-slate-400">{PILLAR_META[kpi.pillar].shortLabel}</td>
                    <td className="px-3 py-2 font-semibold text-white">
                      {formatKpiValue(s.latest, kpi.unit)}
                    </td>
                    <td className="px-3 py-2 text-slate-300">
                      {formatKpiValue(kpi.target, kpi.unit)}
                    </td>
                    <td className="px-3 py-2 text-slate-300">
                      {formatKpiValue(s.p50, kpi.unit)}
                    </td>
                    <td className="px-3 py-2">
                      <RagBadge status={s.rag} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <h3 className="mt-6 mb-2 text-sm font-semibold uppercase tracking-wider text-slate-300">
          Projects Portfolio
        </h3>
        <div className="overflow-x-auto rounded-lg border border-slate-800">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950 text-slate-400">
              <tr>
                <th className="px-3 py-2.5">Project</th>
                <th className="px-3 py-2.5">Category</th>
                <th className="px-3 py-2.5">Status</th>
                <th className="px-3 py-2.5">Progress</th>
                <th className="px-3 py-2.5">Target Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {data.projects.map((p) => (
                <tr key={p.id}>
                  <td className="px-3 py-2 font-medium text-white">{p.name}</td>
                  <td className="px-3 py-2 text-slate-400">{p.category}</td>
                  <td className="px-3 py-2 uppercase text-slate-300">{p.status}</td>
                  <td className="px-3 py-2 text-slate-200">{p.progress}%</td>
                  <td className="px-3 py-2 text-slate-400">{p.targetDate}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
