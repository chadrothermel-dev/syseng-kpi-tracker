import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Clock,
  FolderCheck,
  Gauge,
  Zap,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { AppData, KpiPillar } from '../types/kpi';
import { PILLAR_META } from '../types/kpi';
import {
  calculateDoraTier,
  calculateOverallHealth,
  formatKpiValue,
  getKpiStats,
} from '../utils/kpiMath';
import { DoraTierBadge, RagBadge } from './RagBadge';

interface OverviewDashboardProps {
  data: AppData;
  onQuickLogForKpi: (kpiId: string) => void;
  onNavigateToKpis: () => void;
  onNavigateToProjects: () => void;
}

export function OverviewDashboard({
  data,
  onQuickLogForKpi,
  onNavigateToKpis,
  onNavigateToProjects,
}: OverviewDashboardProps) {
  const [selectedKpiId, setSelectedKpiId] = useState<string>(data.kpis[0]?.id ?? '');

  const health = useMemo(
    () => calculateOverallHealth(data.kpis, data.entries),
    [data.kpis, data.entries]
  );

  const dora = useMemo(
    () => calculateDoraTier(data.kpis, data.entries),
    [data.kpis, data.entries]
  );

  const activeProjects = data.projects.filter((p) => p.status !== 'completed');
  const atRiskProjects = data.projects.filter(
    (p) => p.status === 'at-risk' || p.status === 'delayed'
  );

  const totalHoursSaved = useMemo(() => {
    const toilKpi = data.kpis.find((k) => k.id === 'kpi-toil-saved');
    const latestToil = toilKpi ? getKpiStats(toilKpi, data.entries).latest ?? 0 : 0;
    const taskSaved = data.tasks
      .filter((t) => t.status === 'done')
      .reduce((acc, t) => acc + (t.hoursSavedEstimate || 0), 0);
    return { weeklyToil: latestToil, projectSaved: taskSaved };
  }, [data.kpis, data.entries, data.tasks]);

  const selectedKpi =
    data.kpis.find((k) => k.id === selectedKpiId) ?? data.kpis[0];

  const trendChartData = useMemo(() => {
    if (!selectedKpi) return [];
    return data.entries
      .filter((e) => e.kpiId === selectedKpi.id)
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((e) => ({
        date: e.date.slice(5), // MM-DD
        fullDate: e.date,
        value: e.value,
        note: e.note,
      }));
  }, [data.entries, selectedKpi]);

  const pillarChartData = useMemo(
    () =>
      (['dora', 'sre', 'itil', 'project'] as KpiPillar[]).map((pillar) => ({
        pillar: PILLAR_META[pillar].shortLabel,
        score: health.pillarScores[pillar],
        color: PILLAR_META[pillar].accent,
      })),
    [health.pillarScores]
  );

  const attentionKpis = useMemo(() => {
    return data.kpis
      .map((kpi) => ({ kpi, stats: getKpiStats(kpi, data.entries) }))
      .filter((item) => item.stats.rag === 'red' || item.stats.rag === 'amber');
  }, [data.kpis, data.entries]);

  const recentEntries = useMemo(() => {
    const kpiMap = new Map(data.kpis.map((k) => [k.id, k]));
    return [...data.entries]
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
      .slice(0, 6)
      .map((e) => ({ entry: e, kpi: kpiMap.get(e.kpiId) }));
  }, [data.entries, data.kpis]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Systems Engineering KPI Overview
          </h1>
          <p className="text-sm text-slate-400">
            Unified telemetry across DORA delivery, SRE reliability, ITIL governance, and project execution.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <Clock className="h-3.5 w-3.5" />
          <span>{data.entries.length} total logged observations</span>
        </div>
      </div>

      {/* Top Executive Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-400">
            <span>PORTFOLIO HEALTH SCORE</span>
            <Gauge className="h-4 w-4 text-indigo-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-white">{health.score}</span>
            <span className="text-sm text-slate-400">/ 100</span>
          </div>
          <div className="mt-3 flex flex-wrap gap-2 text-xs">
            <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-emerald-300">
              {health.green} Green
            </span>
            <span className="rounded bg-amber-500/15 px-2 py-0.5 text-amber-300">
              {health.amber} Amber
            </span>
            <span className="rounded bg-rose-500/15 px-2 py-0.5 text-rose-300">
              {health.red} Red
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-400">
            <span>DORA DELIVERY TIER</span>
            <Zap className="h-4 w-4 text-indigo-400" />
          </div>
          <div className="mt-2.5">
            <DoraTierBadge tier={dora.tier} />
          </div>
          <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-slate-400">
            <div>
              DF: <span className="text-slate-200">{formatKpiValue(dora.dfValue, '/wk')}</span>
            </div>
            <div>
              LT: <span className="text-slate-200">{formatKpiValue(dora.ltValue, 'hrs')}</span>
            </div>
            <div>
              CFR: <span className="text-slate-200">{formatKpiValue(dora.cfrValue, '%')}</span>
            </div>
            <div>
              MTTR: <span className="text-slate-200">{formatKpiValue(dora.mttrValue, 'min')}</span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onNavigateToProjects}
          className="cursor-pointer rounded-xl border border-slate-800 bg-slate-900/70 p-5 text-left transition hover:border-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-400">
            <span>ACTIVE PROJECTS</span>
            <FolderCheck className="h-4 w-4 text-amber-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-white">{activeProjects.length}</span>
            <span className="text-sm text-slate-400">of {data.projects.length} total</span>
          </div>
          <p className="mt-3 text-xs text-slate-400">
            {atRiskProjects.length > 0 ? (
              <span className="text-amber-300">{atRiskProjects.length} project(s) need attention</span>
            ) : (
              <span className="text-emerald-300">All active projects on track</span>
            )}
          </p>
        </button>

        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-400">
            <span>TOIL & AUTOMATION ROI</span>
            <ArrowUpRight className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-white">{totalHoursSaved.weeklyToil}</span>
            <span className="text-sm text-slate-400">hrs / wk saved</span>
          </div>
          <p className="mt-3 text-xs text-slate-400">
            +{totalHoursSaved.projectSaved} hrs from completed automation tasks
          </p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5 lg:col-span-2">
          <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-base font-semibold text-white">KPI Trend vs. Target</h2>
              <p className="text-xs text-slate-400">
                {selectedKpi?.description ?? 'Select a KPI to inspect historical trajectory'}
              </p>
            </div>
            <select
              value={selectedKpi?.id ?? ''}
              onChange={(e) => setSelectedKpiId(e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-medium text-white focus:border-indigo-500 focus:outline-none"
            >
              {data.kpis.map((k) => (
                <option key={k.id} value={k.id}>
                  [{PILLAR_META[k.pillar].shortLabel}] {k.name}
                </option>
              ))}
            </select>
          </div>

          <div className="h-64 w-full">
            {trendChartData.length > 0 && selectedKpi ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendChartData} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="kpiGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="date" stroke="#64748b" fontSize={12} />
                  <YAxis stroke="#64748b" fontSize={12} domain={['auto', 'auto']} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      borderColor: '#334155',
                      borderRadius: '0.5rem',
                      fontSize: '12px',
                    }}
                    formatter={(val) => [
                      formatKpiValue(Number(val), selectedKpi.unit),
                      selectedKpi.name,
                    ]}
                  />
                  <ReferenceLine
                    y={selectedKpi.target}
                    stroke="#10b981"
                    strokeDasharray="4 4"
                    label={{
                      value: `Target: ${formatKpiValue(selectedKpi.target, selectedKpi.unit)}`,
                      fill: '#34d399',
                      fontSize: 11,
                      position: 'insideTopRight',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="value"
                    stroke="#818cf8"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#kpiGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full flex-col items-center justify-center text-sm text-slate-400">
                <p>No entries logged for this KPI yet.</p>
                {selectedKpi && (
                  <button
                    onClick={() => onQuickLogForKpi(selectedKpi.id)}
                    className="mt-2 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500"
                  >
                    Log First Entry
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
          <h2 className="text-base font-semibold text-white">Pillar Attainment (%)</h2>
          <p className="mb-4 text-xs text-slate-400">Average target attainment per framework pillar</p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={pillarChartData} layout="vertical" margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" horizontal={false} />
                <XAxis type="number" domain={[0, 100]} stroke="#64748b" fontSize={12} />
                <YAxis type="category" dataKey="pillar" stroke="#94a3b8" fontSize={12} width={65} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '0.5rem',
                    fontSize: '12px',
                  }}
                  formatter={(val) => [`${val}%`, 'Attainment']}
                />
                <Bar dataKey="score" radius={[0, 6, 6, 0]} barSize={24}>
                  {pillarChartData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Row: Attention Needed + Recent Entries */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-400" />
              <h2 className="text-base font-semibold text-white">Attention Needed</h2>
            </div>
            <button
              onClick={onNavigateToKpis}
              className="text-xs font-medium text-indigo-400 hover:text-indigo-300"
            >
              View all KPIs →
            </button>
          </div>

          {attentionKpis.length === 0 && atRiskProjects.length === 0 ? (
            <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-4 text-sm text-emerald-300">
              All tracked KPIs and projects are currently meeting targets.
            </div>
          ) : (
            <div className="space-y-2.5">
              {attentionKpis.map(({ kpi, stats }) => (
                <div
                  key={kpi.id}
                  className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/60 px-3.5 py-2.5"
                >
                  <div>
                    <div className="text-sm font-medium text-white">{kpi.name}</div>
                    <div className="text-xs text-slate-400">
                      Latest: {formatKpiValue(stats.latest, kpi.unit)} · Target:{' '}
                      {formatKpiValue(kpi.target, kpi.unit)}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <RagBadge status={stats.rag} />
                    <button
                      onClick={() => onQuickLogForKpi(kpi.id)}
                      className="rounded border border-slate-700 px-2 py-1 text-xs text-slate-300 hover:bg-slate-800"
                    >
                      Update
                    </button>
                  </div>
                </div>
              ))}
              {atRiskProjects.map((proj) => (
                <button
                  type="button"
                  key={proj.id}
                  onClick={onNavigateToProjects}
                  className="flex w-full cursor-pointer items-center justify-between rounded-lg border border-amber-500/20 bg-amber-500/5 px-3.5 py-2.5 text-left hover:bg-amber-500/10 focus:outline-none focus:ring-2 focus:ring-amber-500"
                >
                  <div>
                    <div className="text-sm font-medium text-white">{proj.name}</div>
                    <div className="text-xs text-slate-400">
                      Project {proj.status.replace('-', ' ')} · {proj.progress}% complete · Due {proj.targetDate}
                    </div>
                  </div>
                  <span className="rounded-full bg-amber-500/20 px-2.5 py-0.5 text-xs font-medium text-amber-300 uppercase">
                    {proj.status}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
          <h2 className="mb-4 text-base font-semibold text-white">Recent KPI Observations</h2>
          {recentEntries.length === 0 ? (
            <p className="text-sm text-slate-400">No observations logged yet.</p>
          ) : (
            <div className="space-y-2.5">
              {recentEntries.map(({ entry, kpi }) => (
                <div
                  key={entry.id}
                  className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/60 px-3.5 py-2.5"
                >
                  <div className="min-w-0 pr-3">
                    <div className="truncate text-sm font-medium text-white">
                      {kpi?.name ?? entry.kpiId}
                    </div>
                    <div className="truncate text-xs text-slate-400">
                      {entry.date}
                      {entry.note ? ` · ${entry.note}` : ''}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5 text-sm font-semibold text-indigo-300">
                    {kpi ? formatKpiValue(entry.value, kpi.unit) : entry.value}
                    {kpi && kpi.direction === 'higher-better' ? (
                      <ArrowUpRight className="h-3.5 w-3.5 text-slate-500" />
                    ) : (
                      <ArrowDownRight className="h-3.5 w-3.5 text-slate-500" />
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
