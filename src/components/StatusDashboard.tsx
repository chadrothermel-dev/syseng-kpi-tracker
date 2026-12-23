import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  FileSpreadsheet,
  FileText,
  FolderKanban,
  Gauge,
  Globe,
  Printer,
  Search,
  Zap,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { AppData, KpiPillar, ProjectStatus, RagStatus } from '../types/kpi';
import { PILLAR_META } from '../types/kpi';
import {
  downloadFile,
  exportSummaryToCsv,
  generateDashboardHtmlSnapshot,
  generateMarkdownReport,
  generateShareableStatusText,
} from '../utils/exporters';
import {
  calculateDoraTier,
  calculateOverallHealth,
  formatKpiValue,
  getKpiStats,
  getLocalDateString,
} from '../utils/kpiMath';
import { DoraTierBadge, RagBadge } from './RagBadge';

interface StatusDashboardProps {
  data: AppData;
  onQuickLogForKpi: (kpiId: string) => void;
  onNavigateToProjects: () => void;
  onNavigateToKpis: () => void;
}

const PROJ_STATUS_STYLES: Record<ProjectStatus, string> = {
  'on-track': 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  'at-risk': 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  delayed: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  completed: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
};

export function StatusDashboard({
  data,
  onQuickLogForKpi,
  onNavigateToProjects,
  onNavigateToKpis,
}: StatusDashboardProps) {
  const [pillarFilter, setPillarFilter] = useState<'all' | KpiPillar>('all');
  const [ragFilter, setRagFilter] = useState<'all' | RagStatus>('all');
  const [projectStatusFilter, setProjectStatusFilter] = useState<'all' | ProjectStatus>('all');
  const [search, setSearch] = useState('');
  const [copied, setCopied] = useState(false);
  const [snapshotDate] = useState(() => getLocalDateString());

  const health = useMemo(
    () => calculateOverallHealth(data.kpis, data.entries),
    [data.kpis, data.entries]
  );

  const dora = useMemo(
    () => calculateDoraTier(data.kpis, data.entries),
    [data.kpis, data.entries]
  );

  const filteredKpis = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.kpis
      .map((kpi) => ({ kpi, stats: getKpiStats(kpi, data.entries) }))
      .filter(({ kpi, stats }) => {
        if (pillarFilter !== 'all' && kpi.pillar !== pillarFilter) return false;
        if (ragFilter !== 'all' && stats.rag !== ragFilter) return false;
        if (
          q &&
          !kpi.name.toLowerCase().includes(q) &&
          !kpi.description.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      });
  }, [data.kpis, data.entries, pillarFilter, ragFilter, search]);

  const filteredProjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.projects.filter((p) => {
      if (projectStatusFilter !== 'all' && p.status !== projectStatusFilter) return false;
      if (
        q &&
        !p.name.toLowerCase().includes(q) &&
        !p.category.toLowerCase().includes(q) &&
        !p.description.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [data.projects, projectStatusFilter, search]);

  const taskTotals = useMemo(() => {
    const done = data.tasks.filter((t) => t.status === 'done').length;
    const blocked = data.tasks.filter((t) => t.status === 'blocked').length;
    const inProgress = data.tasks.filter((t) => t.status === 'in-progress').length;
    return { total: data.tasks.length, done, blocked, inProgress };
  }, [data.tasks]);

  const hoursTotals = useMemo(() => {
    const budget = filteredProjects.reduce((acc, p) => acc + p.budgetHours, 0);
    const actual = filteredProjects.reduce((acc, p) => acc + p.actualHours, 0);
    const pct = budget > 0 ? Math.round((actual / budget) * 100) : 0;
    return { budget, actual, pct };
  }, [filteredProjects]);

  const projectProgressChartData = useMemo(
    () =>
      filteredProjects.map((p) => ({
        name: p.name.length > 22 ? `${p.name.slice(0, 20)}…` : p.name,
        progress: p.progress,
        color:
          p.status === 'on-track'
            ? '#10b981'
            : p.status === 'at-risk'
              ? '#f59e0b'
              : p.status === 'delayed'
                ? '#f43f5e'
                : '#6366f1',
      })),
    [filteredProjects]
  );

  const ragDistributionData = useMemo(
    () => [
      { label: 'On Target', count: health.green, color: '#10b981' },
      { label: 'Warning', count: health.amber, color: '#f59e0b' },
      { label: 'At Risk', count: health.red, color: '#f43f5e' },
      { label: 'No Data', count: health.none, color: '#64748b' },
    ],
    [health]
  );

  const activeFilters = {
    pillar: pillarFilter,
    rag: ragFilter,
    projectStatus: projectStatusFilter,
  };

  const handleCopyShareSummary = async () => {
    const text = generateShareableStatusText(data, activeFilters);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      downloadFile(text, `syseng-status-summary-${snapshotDate}.txt`, 'text/plain;charset=utf-8');
    }
  };

  const handleExportHtml = () => {
    const html = generateDashboardHtmlSnapshot(data, activeFilters);
    downloadFile(html, `syseng-status-dashboard-${snapshotDate}.html`, 'text/html;charset=utf-8');
  };

  const handleExportMarkdown = () => {
    const pillars: KpiPillar[] =
      pillarFilter === 'all' ? ['dora', 'sre', 'itil', 'project'] : [pillarFilter];
    const md = generateMarkdownReport(data, {
      title: 'SysEng KPI Studio — Detailed Status Dashboard',
      executiveSummary: `Portfolio Health: ${health.score}/100 | DORA Tier: ${dora.tier} | Tasks Completed: ${taskTotals.done}/${taskTotals.total}`,
      pillars,
    });
    downloadFile(md, `syseng-status-dashboard-${snapshotDate}.md`, 'text/markdown;charset=utf-8');
  };

  const handleExportCsv = () => {
    const csv = exportSummaryToCsv(
      filteredKpis.map((item) => item.kpi),
      data.entries
    );
    downloadFile(csv, `syseng-kpi-status-${snapshotDate}.csv`, 'text/csv;charset=utf-8');
  };

  return (
    <div className="space-y-6">
      {/* Header & Export/Share Bar */}
      <div className="no-print flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Detailed Status Dashboard
          </h1>
          <p className="text-sm text-slate-400">
            Unified real-time status across all KPIs, projects, tasks, and hours — ready to export or share.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopyShareSummary}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-500"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copied Summary!' : 'Copy Share Summary'}
          </button>
          <button
            type="button"
            onClick={handleExportHtml}
            className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-500/40 bg-indigo-500/15 px-3.5 py-2 text-xs font-semibold text-indigo-200 hover:bg-indigo-500/25"
            title="Download a self-contained HTML dashboard file anyone can open in a browser"
          >
            <Globe className="h-3.5 w-3.5" />
            Export HTML Dashboard
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800"
          >
            <Printer className="h-3.5 w-3.5" />
            Print / PDF
          </button>
          <button
            type="button"
            onClick={handleExportMarkdown}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800"
          >
            <FileText className="h-3.5 w-3.5 text-indigo-400" />
            .MD
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-400" />
            .CSV
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="no-print flex flex-col gap-3 rounded-xl border border-slate-800 bg-slate-900/70 p-4 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="absolute top-2.5 left-3 h-4 w-4 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter KPIs or projects by name, category, or description..."
            className="w-full rounded-lg border border-slate-700 bg-slate-950 py-2 pr-3 pl-9 text-sm text-white focus:border-indigo-500 focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <select
            value={pillarFilter}
            onChange={(e) => setPillarFilter(e.target.value as 'all' | KpiPillar)}
            aria-label="Filter by KPI Pillar"
            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-medium text-white"
          >
            <option value="all">All Pillars</option>
            {(['dora', 'sre', 'itil', 'project'] as KpiPillar[]).map((p) => (
              <option key={p} value={p}>
                {PILLAR_META[p].label}
              </option>
            ))}
          </select>
          <select
            value={ragFilter}
            onChange={(e) => setRagFilter(e.target.value as 'all' | RagStatus)}
            aria-label="Filter by KPI RAG Status"
            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-medium text-white"
          >
            <option value="all">All KPI Statuses</option>
            <option value="green">On Target (Green)</option>
            <option value="amber">Warning (Amber)</option>
            <option value="red">At Risk (Red)</option>
            <option value="none">No Data</option>
          </select>
          <select
            value={projectStatusFilter}
            onChange={(e) => setProjectStatusFilter(e.target.value as 'all' | ProjectStatus)}
            aria-label="Filter by Project Status"
            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-medium text-white"
          >
            <option value="all">All Project Statuses</option>
            <option value="on-track">On Track</option>
            <option value="at-risk">At Risk</option>
            <option value="delayed">Delayed</option>
            <option value="completed">Completed</option>
          </select>
        </div>
      </div>

      {/* Printable Dashboard Body */}
      <div className="print-container space-y-6">
        {/* Print Header */}
        <div className="hidden print-only border-b border-slate-300 pb-3">
          <div className="flex items-baseline justify-between">
            <h1 className="text-xl font-bold">SysEng KPI Studio — Detailed Status Dashboard</h1>
            <span className="text-xs">Snapshot: {snapshotDate}</span>
          </div>
        </div>

        {/* Executive Status Strip */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
            <div className="flex items-center justify-between text-xs font-medium text-slate-400">
              <span>PORTFOLIO HEALTH</span>
              <Gauge className="h-4 w-4 text-indigo-400" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-3xl font-bold text-white">{health.score}</span>
              <span className="text-xs text-slate-400">/ 100</span>
            </div>
            <div className="mt-2 text-xs text-slate-400">
              {health.green} Green · {health.amber} Amber · {health.red} Red
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
            <div className="flex items-center justify-between text-xs font-medium text-slate-400">
              <span>DORA DELIVERY TIER</span>
              <Zap className="h-4 w-4 text-indigo-400" />
            </div>
            <div className="mt-2">
              <DoraTierBadge tier={dora.tier} />
            </div>
            <div className="mt-2 text-xs text-slate-400">
              DF: {formatKpiValue(dora.dfValue, '/wk')} · MTTR: {formatKpiValue(dora.mttrValue, 'min')}
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
            <div className="flex items-center justify-between text-xs font-medium text-slate-400">
              <span>PROJECTS & TASKS</span>
              <FolderKanban className="h-4 w-4 text-amber-400" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-3xl font-bold text-white">{filteredProjects.length}</span>
              <span className="text-xs text-slate-400">projects shown</span>
            </div>
            <div className="mt-2 text-xs text-slate-400">
              {taskTotals.done}/{taskTotals.total} tasks done
              {taskTotals.blocked > 0 ? ` · ${taskTotals.blocked} blocked` : ''}
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
            <div className="flex items-center justify-between text-xs font-medium text-slate-400">
              <span>HOURS UTILIZATION</span>
              <Clock className="h-4 w-4 text-emerald-400" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-3xl font-bold text-white">{hoursTotals.actual}</span>
              <span className="text-xs text-slate-400">/ {hoursTotals.budget}h budget</span>
            </div>
            <div className="mt-2 text-xs text-slate-400">
              {hoursTotals.pct}% of budgeted hours logged
            </div>
          </div>
        </div>

        {/* Visual Charts Row */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-white">Project Completion (%)</h2>
                <p className="text-xs text-slate-400">Progress across filtered projects</p>
              </div>
              <button
                type="button"
                onClick={onNavigateToProjects}
                className="no-print text-xs font-medium text-indigo-400 hover:text-indigo-300"
              >
                Manage Projects →
              </button>
            </div>
            <div className="h-52 w-full">
              {projectProgressChartData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={projectProgressChartData}
                    layout="vertical"
                    margin={{ top: 4, right: 20, left: 10, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" horizontal={false} />
                    <XAxis type="number" domain={[0, 100]} stroke="#64748b" fontSize={11} />
                    <YAxis type="category" dataKey="name" stroke="#94a3b8" fontSize={11} width={130} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        borderColor: '#334155',
                        borderRadius: '0.5rem',
                        fontSize: '12px',
                      }}
                      formatter={(val) => [`${val}%`, 'Progress']}
                    />
                    <Bar dataKey="progress" radius={[0, 6, 6, 0]} barSize={18}>
                      {projectProgressChartData.map((entry, idx) => (
                        <Cell key={idx} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center text-xs text-slate-400">
                  No projects match the current filter.
                </div>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-white">KPI Health Distribution</h2>
                <p className="text-xs text-slate-400">Target attainment breakdown across all KPIs</p>
              </div>
              <button
                type="button"
                onClick={onNavigateToKpis}
                className="no-print text-xs font-medium text-indigo-400 hover:text-indigo-300"
              >
                Explore Trends →
              </button>
            </div>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={ragDistributionData} margin={{ top: 8, right: 16, left: 0, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                  <XAxis dataKey="label" stroke="#94a3b8" fontSize={11} />
                  <YAxis allowDecimals={false} stroke="#64748b" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      borderColor: '#334155',
                      borderRadius: '0.5rem',
                      fontSize: '12px',
                    }}
                    formatter={(val) => [`${val} KPIs`, 'Count']}
                  />
                  <Bar dataKey="count" radius={[6, 6, 0, 0]} barSize={38}>
                    {ragDistributionData.map((entry, idx) => (
                      <Cell key={idx} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Detailed KPI Status Matrix */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-semibold text-white">
              KPI Status Matrix ({filteredKpis.length})
            </h2>
            <span className="text-xs text-slate-400">Snapshot: {snapshotDate}</span>
          </div>

          <div className="overflow-x-auto rounded-lg border border-slate-800">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950 text-slate-400 uppercase">
                <tr>
                  <th className="px-3.5 py-2.5">KPI Metric</th>
                  <th className="px-3.5 py-2.5">Latest</th>
                  <th className="px-3.5 py-2.5">Target</th>
                  <th className="px-3.5 py-2.5">Median (p50)</th>
                  <th className="px-3.5 py-2.5">Delta</th>
                  <th className="px-3.5 py-2.5">Attainment</th>
                  <th className="px-3.5 py-2.5">Status</th>
                  <th className="px-3.5 py-2.5">Last Logged</th>
                  <th className="no-print px-3.5 py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {filteredKpis.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-4 py-6 text-center text-slate-400">
                      No KPIs match the active filters.
                    </td>
                  </tr>
                ) : (
                  filteredKpis.map(({ kpi, stats }) => (
                    <tr key={kpi.id} className="hover:bg-slate-800/30">
                      <td className="px-3.5 py-2.5">
                        <div className="font-medium text-white">{kpi.name}</div>
                        <div className="text-[11px] text-slate-400">
                          {PILLAR_META[kpi.pillar].shortLabel}
                        </div>
                      </td>
                      <td className="px-3.5 py-2.5 font-semibold text-white">
                        {formatKpiValue(stats.latest, kpi.unit)}
                      </td>
                      <td className="px-3.5 py-2.5 text-emerald-300">
                        {formatKpiValue(kpi.target, kpi.unit)}
                      </td>
                      <td className="px-3.5 py-2.5 text-slate-300">
                        {formatKpiValue(stats.p50, kpi.unit)}
                      </td>
                      <td className="px-3.5 py-2.5">
                        {stats.delta !== null ? (
                          <span
                            className={
                              stats.isPositiveTrend ? 'text-emerald-400' : 'text-rose-400'
                            }
                          >
                            {stats.delta >= 0 ? '+' : ''}
                            {Number(stats.delta.toFixed(2))}
                          </span>
                        ) : (
                          <span className="text-slate-500">—</span>
                        )}
                      </td>
                      <td className="px-3.5 py-2.5">
                        <div className="flex items-center gap-2">
                          <div className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-800">
                            <div
                              className="h-full rounded-full bg-indigo-500"
                              style={{ width: `${Math.min(100, stats.attainmentPct)}%` }}
                            />
                          </div>
                          <span className="text-[11px] text-slate-400">
                            {Math.round(stats.attainmentPct)}%
                          </span>
                        </div>
                      </td>
                      <td className="px-3.5 py-2.5">
                        <RagBadge status={stats.rag} />
                      </td>
                      <td className="px-3.5 py-2.5 text-slate-400">{stats.latestDate ?? '—'}</td>
                      <td className="no-print px-3.5 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => onQuickLogForKpi(kpi.id)}
                          className="rounded border border-slate-700 px-2 py-1 text-[11px] text-slate-300 hover:bg-slate-800 hover:text-white"
                        >
                          + Log
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Detailed Projects & Tasks Status Breakdown */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-white">
              Projects & Task Status ({filteredProjects.length})
            </h2>
            <button
              type="button"
              onClick={handleExportHtml}
              className="no-print inline-flex items-center gap-1 text-xs font-medium text-indigo-400 hover:text-indigo-300"
            >
              <Download className="h-3.5 w-3.5" />
              Download Shareable Snapshot
            </button>
          </div>

          {filteredProjects.length === 0 ? (
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-6 text-center text-xs text-slate-400">
              No projects match the active filters.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {filteredProjects.map((proj) => {
                const pTasks = data.tasks.filter((t) => t.projectId === proj.id);
                const done = pTasks.filter((t) => t.status === 'done').length;
                const blocked = pTasks.filter((t) => t.status === 'blocked');
                const openTasks = pTasks.filter((t) => t.status !== 'done');
                const savedHrs = pTasks
                  .filter((t) => t.status === 'done')
                  .reduce((acc, t) => acc + (t.hoursSavedEstimate || 0), 0);

                return (
                  <div
                    key={proj.id}
                    className="rounded-xl border border-slate-800 bg-slate-900/70 p-5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-[11px] text-slate-400">
                          {proj.category} · Owner: {proj.owner}
                        </div>
                        <h3 className="mt-1 text-base font-semibold text-white">{proj.name}</h3>
                      </div>
                      <span
                        className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase ${PROJ_STATUS_STYLES[proj.status]}`}
                      >
                        {proj.status.replace('-', ' ')}
                      </span>
                    </div>

                    <p className="mt-1.5 text-xs text-slate-400">{proj.description}</p>

                    <div className="mt-3">
                      <div className="mb-1 flex justify-between text-xs text-slate-300">
                        <span>Progress: {proj.progress}%</span>
                        <span className="text-slate-400">
                          {proj.actualHours}/{proj.budgetHours}h · Due {proj.targetDate}
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full rounded-full bg-indigo-500"
                          style={{ width: `${proj.progress}%` }}
                        />
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-400">
                      <span className="inline-flex items-center gap-1 text-emerald-300">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {done}/{pTasks.length} tasks done
                      </span>
                      {blocked.length > 0 && (
                        <span className="inline-flex items-center gap-1 text-rose-300">
                          <AlertCircle className="h-3.5 w-3.5" />
                          {blocked.length} blocked
                        </span>
                      )}
                      {savedHrs > 0 && (
                        <span className="text-emerald-400">+{savedHrs}h saved</span>
                      )}
                    </div>

                    {openTasks.length > 0 && (
                      <div className="mt-3 space-y-1 border-t border-slate-800 pt-2.5">
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                          Open / Blocked Tasks
                        </div>
                        {openTasks.map((t) => (
                          <div
                            key={t.id}
                            className="flex items-center justify-between gap-2 text-xs text-slate-300"
                          >
                            <span className="truncate">
                              • {t.title}
                            </span>
                            <span
                              className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] uppercase ${
                                t.status === 'blocked'
                                  ? 'bg-rose-500/15 text-rose-300'
                                  : t.status === 'in-progress'
                                    ? 'bg-indigo-500/15 text-indigo-300'
                                    : 'bg-slate-800 text-slate-400'
                              }`}
                            >
                              {t.status}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
