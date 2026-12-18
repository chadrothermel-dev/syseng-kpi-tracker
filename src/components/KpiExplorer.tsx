import { useMemo, useState } from 'react';
import { Plus, Search, Trash2, TrendingDown, TrendingUp, X } from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { AppData, KpiDefinition, KpiDirection, KpiPillar, RagStatus } from '../types/kpi';
import { PILLAR_META } from '../types/kpi';
import { formatKpiValue, getKpiStats } from '../utils/kpiMath';
import { RagBadge } from './RagBadge';

interface KpiExplorerProps {
  data: AppData;
  onQuickLogForKpi: (kpiId: string) => void;
  onAddKpi: (kpi: Omit<KpiDefinition, 'id'>) => void;
  onDeleteEntry: (entryId: string) => void;
}

export function KpiExplorer({
  data,
  onQuickLogForKpi,
  onAddKpi,
  onDeleteEntry,
}: KpiExplorerProps) {
  const [pillarFilter, setPillarFilter] = useState<'all' | KpiPillar>('all');
  const [ragFilter, setRagFilter] = useState<'all' | RagStatus>('all');
  const [search, setSearch] = useState('');
  const [detailKpiId, setDetailKpiId] = useState<string | null>(null);
  const [showNewModal, setShowNewModal] = useState(false);

  // New KPI form state
  const [newName, setNewName] = useState('');
  const [newPillar, setNewPillar] = useState<KpiPillar>('itil');
  const [newUnit, setNewUnit] = useState('%');
  const [newDirection, setNewDirection] = useState<KpiDirection>('higher-better');
  const [newTarget, setNewTarget] = useState('95');
  const [newWarn, setNewWarn] = useState('85');
  const [newDesc, setNewDesc] = useState('');

  const enrichedKpis = useMemo(() => {
    return data.kpis
      .map((kpi) => ({ kpi, stats: getKpiStats(kpi, data.entries) }))
      .filter(({ kpi, stats }) => {
        if (pillarFilter !== 'all' && kpi.pillar !== pillarFilter) return false;
        if (ragFilter !== 'all' && stats.rag !== ragFilter) return false;
        if (
          search.trim() &&
          !kpi.name.toLowerCase().includes(search.toLowerCase()) &&
          !kpi.description.toLowerCase().includes(search.toLowerCase())
        ) {
          return false;
        }
        return true;
      });
  }, [data.kpis, data.entries, pillarFilter, ragFilter, search]);

  const detailKpi = detailKpiId ? data.kpis.find((k) => k.id === detailKpiId) : null;
  const detailStats = detailKpi ? getKpiStats(detailKpi, data.entries) : null;
  const detailEntries = useMemo(() => {
    if (!detailKpi) return [];
    return data.entries
      .filter((e) => e.kpiId === detailKpi.id)
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [data.entries, detailKpi]);

  const handleCreateKpi = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    onAddKpi({
      name: newName.trim(),
      pillar: newPillar,
      unit: newUnit.trim() || 'count',
      direction: newDirection,
      target: Number(newTarget) || 0,
      warningThreshold: Number(newWarn) || 0,
      description: newDesc.trim() || 'Custom Systems Engineering KPI',
    });
    setNewName('');
    setNewDesc('');
    setShowNewModal(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">KPIs & Historical Trends</h1>
          <p className="text-sm text-slate-400">
            Click any metric card to inspect its trend, median (p50), and observation log.
          </p>
        </div>
        <button
          onClick={() => setShowNewModal(true)}
          className="inline-flex items-center gap-2 rounded-lg border border-indigo-500/40 bg-indigo-500/15 px-3.5 py-2 text-sm font-medium text-indigo-200 hover:bg-indigo-500/25"
        >
          <Plus className="h-4 w-4" />
          New Custom KPI
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-800 bg-slate-900/70 p-4 md:flex-row md:items-center">
        <div className="relative flex-1">
          <Search className="absolute top-2.5 left-3 h-4 w-4 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search KPIs by name or description..."
            className="w-full rounded-lg border border-slate-700 bg-slate-950 py-2 pr-3 pl-9 text-sm text-white focus:border-indigo-500 focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <select
            value={pillarFilter}
            onChange={(e) => setPillarFilter(e.target.value as 'all' | KpiPillar)}
            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-medium text-white focus:border-indigo-500 focus:outline-none"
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
            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-medium text-white focus:border-indigo-500 focus:outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="green">On Target (Green)</option>
            <option value="amber">Warning (Amber)</option>
            <option value="red">At Risk (Red)</option>
            <option value="none">No Data</option>
          </select>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {enrichedKpis.map(({ kpi, stats }) => (
          <div
            key={kpi.id}
            onClick={() => setDetailKpiId(kpi.id)}
            className="group cursor-pointer rounded-xl border border-slate-800 bg-slate-900/70 p-5 transition hover:border-indigo-500/50 hover:bg-slate-900"
          >
            <div className="flex items-start justify-between gap-2">
              <span
                className="rounded px-2 py-0.5 text-[11px] font-semibold uppercase"
                style={{
                  backgroundColor: `${PILLAR_META[kpi.pillar].accent}22`,
                  color: PILLAR_META[kpi.pillar].accent,
                }}
              >
                {PILLAR_META[kpi.pillar].shortLabel}
              </span>
              <RagBadge status={stats.rag} />
            </div>

            <h3 className="mt-3 text-base font-semibold text-white group-hover:text-indigo-300">
              {kpi.name}
            </h3>
            <p className="mt-1 line-clamp-2 text-xs text-slate-400">{kpi.description}</p>

            <div className="mt-4 flex items-baseline justify-between">
              <div>
                <span className="text-2xl font-bold text-white">
                  {formatKpiValue(stats.latest, kpi.unit)}
                </span>
                <span className="ml-2 text-xs text-slate-400">
                  Target: {formatKpiValue(kpi.target, kpi.unit)}
                </span>
              </div>
              {stats.delta !== null && (
                <span
                  className={`inline-flex items-center gap-0.5 text-xs font-medium ${
                    stats.isPositiveTrend ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {stats.delta >= 0 ? (
                    <TrendingUp className="h-3.5 w-3.5" />
                  ) : (
                    <TrendingDown className="h-3.5 w-3.5" />
                  )}
                  {stats.delta >= 0 ? '+' : ''}
                  {Number(stats.delta.toFixed(2))}
                </span>
              )}
            </div>

            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${Math.min(100, stats.attainmentPct)}%`,
                  backgroundColor:
                    stats.rag === 'green'
                      ? '#10b981'
                      : stats.rag === 'amber'
                        ? '#f59e0b'
                        : stats.rag === 'red'
                          ? '#f43f5e'
                          : '#475569',
                }}
              />
            </div>

            <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400">
              <span>p50: {formatKpiValue(stats.p50, kpi.unit)}</span>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onQuickLogForKpi(kpi.id);
                }}
                className="rounded border border-slate-700 px-2 py-0.5 text-slate-300 hover:bg-slate-800 hover:text-white"
              >
                + Log
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* KPI Detail Modal */}
      {detailKpi && detailStats && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <RagBadge status={detailStats.rag} />
                  <span className="text-xs text-slate-400">
                    {PILLAR_META[detailKpi.pillar].label}
                  </span>
                </div>
                <h2 className="mt-2 text-xl font-bold text-white">{detailKpi.name}</h2>
                <p className="mt-1 text-sm text-slate-400">{detailKpi.description}</p>
              </div>
              <button
                onClick={() => setDetailKpiId(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3">
                <div className="text-[11px] text-slate-400">Latest</div>
                <div className="mt-1 text-lg font-bold text-white">
                  {formatKpiValue(detailStats.latest, detailKpi.unit)}
                </div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3">
                <div className="text-[11px] text-slate-400">Target</div>
                <div className="mt-1 text-lg font-bold text-emerald-300">
                  {formatKpiValue(detailKpi.target, detailKpi.unit)}
                </div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3">
                <div className="text-[11px] text-slate-400">Median (p50)</div>
                <div className="mt-1 text-lg font-bold text-indigo-300">
                  {formatKpiValue(detailStats.p50, detailKpi.unit)}
                </div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3">
                <div className="text-[11px] text-slate-400">Average</div>
                <div className="mt-1 text-lg font-bold text-slate-200">
                  {formatKpiValue(detailStats.average, detailKpi.unit)}
                </div>
              </div>
            </div>

            <div className="mt-5 h-56 w-full rounded-lg border border-slate-800 bg-slate-950/50 p-3">
              {detailEntries.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={detailEntries.map((e) => ({ date: e.date.slice(5), value: e.value }))}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="date" stroke="#64748b" fontSize={11} />
                    <YAxis stroke="#64748b" fontSize={11} domain={['auto', 'auto']} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        borderColor: '#334155',
                        borderRadius: '0.5rem',
                        fontSize: '12px',
                      }}
                    />
                    <ReferenceLine y={detailKpi.target} stroke="#10b981" strokeDasharray="4 4" />
                    <Line
                      type="monotone"
                      dataKey="value"
                      stroke="#818cf8"
                      strokeWidth={2.5}
                      dot={{ r: 3, fill: '#818cf8' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-slate-400">
                  No observations recorded yet.
                </div>
              )}
            </div>

            <div className="mt-5">
              <div className="mb-2 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-white">Observation History</h3>
                <button
                  onClick={() => {
                    const id = detailKpi.id;
                    setDetailKpiId(null);
                    onQuickLogForKpi(id);
                  }}
                  className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500"
                >
                  + Log Observation
                </button>
              </div>
              <div className="max-h-48 overflow-y-auto rounded-lg border border-slate-800">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-950 text-slate-400">
                    <tr>
                      <th className="px-3 py-2">Date</th>
                      <th className="px-3 py-2">Value</th>
                      <th className="px-3 py-2">Note</th>
                      <th className="px-3 py-2 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {[...detailEntries].reverse().map((e) => (
                      <tr key={e.id} className="hover:bg-slate-800/40">
                        <td className="px-3 py-2 text-slate-300">{e.date}</td>
                        <td className="px-3 py-2 font-semibold text-white">
                          {formatKpiValue(e.value, detailKpi.unit)}
                        </td>
                        <td className="px-3 py-2 text-slate-400">{e.note ?? '—'}</td>
                        <td className="px-3 py-2 text-right">
                          <button
                            onClick={() => onDeleteEntry(e.id)}
                            className="text-slate-500 hover:text-rose-400"
                            title="Delete entry"
                          >
                            <Trash2 className="inline h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* New Custom KPI Modal */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-white">Create Custom KPI</h2>
              <button
                onClick={() => setShowNewModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreateKpi} className="space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">KPI Name</label>
                <input
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Backup Restore Test Success Rate"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">Pillar</label>
                  <select
                    value={newPillar}
                    onChange={(e) => setNewPillar(e.target.value as KpiPillar)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                  >
                    {(['dora', 'sre', 'itil', 'project'] as KpiPillar[]).map((p) => (
                      <option key={p} value={p}>
                        {PILLAR_META[p].label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">Unit</label>
                  <input
                    value={newUnit}
                    onChange={(e) => setNewUnit(e.target.value)}
                    placeholder="%, hrs, min, count"
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">Direction</label>
                  <select
                    value={newDirection}
                    onChange={(e) => setNewDirection(e.target.value as KpiDirection)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-2 text-xs text-white"
                  >
                    <option value="higher-better">Higher is better</option>
                    <option value="lower-better">Lower is better</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">Target</label>
                  <input
                    type="number"
                    step="any"
                    required
                    value={newTarget}
                    onChange={(e) => setNewTarget(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">Warning</label>
                  <input
                    type="number"
                    step="any"
                    required
                    value={newWarn}
                    onChange={(e) => setNewWarn(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">Description</label>
                <textarea
                  rows={2}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="How is this metric measured?"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewModal(false)}
                  className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500"
                >
                  Create KPI
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
