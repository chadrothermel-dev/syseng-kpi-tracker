import { useState } from 'react';
import { CheckCircle2, Save } from 'lucide-react';
import type { AppData, KpiEntry } from '../types/kpi';
import { PILLAR_META } from '../types/kpi';
import { evaluateRagStatus, formatKpiValue, getKpiStats } from '../utils/kpiMath';
import { RagBadge } from './RagBadge';

interface BulkCheckInProps {
  data: AppData;
  onSaveBulkEntries: (entries: Omit<KpiEntry, 'id' | 'createdAt'>[]) => void;
}

export function BulkCheckIn({ data, onSaveBulkEntries }: BulkCheckInProps) {
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [values, setValues] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [savedBanner, setSavedBanner] = useState<number | null>(null);

  const handleSaveAll = (e: React.FormEvent) => {
    e.preventDefault();
    const toSave: Omit<KpiEntry, 'id' | 'createdAt'>[] = [];
    for (const kpi of data.kpis) {
      const raw = values[kpi.id];
      if (raw !== undefined && raw.trim() !== '') {
        const num = Number(raw);
        if (!Number.isNaN(num)) {
          toSave.push({
            kpiId: kpi.id,
            value: num,
            date,
            note: notes[kpi.id]?.trim() || undefined,
          });
        }
      }
    }
    if (toSave.length === 0) return;
    onSaveBulkEntries(toSave);
    setValues({});
    setNotes({});
    setSavedBanner(toSave.length);
    setTimeout(() => setSavedBanner(null), 4000);
  };

  const filledCount = Object.values(values).filter((v) => v.trim() !== '').length;

  return (
    <form onSubmit={handleSaveAll} className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Weekly KPI Check-In</h1>
          <p className="text-sm text-slate-400">
            Update multiple KPIs at once in a single sprint or weekly review pass. Leave any row blank to skip it.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div>
            <label className="mr-2 text-xs font-medium text-slate-400">Check-In Date</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={filledCount === 0}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Save className="h-4 w-4" />
            Save {filledCount > 0 ? `(${filledCount})` : 'All'}
          </button>
        </div>
      </div>

      {savedBanner !== null && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
          <CheckCircle2 className="h-4 w-4" />
          Saved {savedBanner} KPI observation(s) for {date}.
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900/70">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-800 bg-slate-950/80 text-xs uppercase text-slate-400">
            <tr>
              <th className="px-4 py-3">KPI Metric</th>
              <th className="px-4 py-3">Previous</th>
              <th className="px-4 py-3">Target</th>
              <th className="px-4 py-3">New Value</th>
              <th className="px-4 py-3">Live Status</th>
              <th className="px-4 py-3">Note (Optional)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/80">
            {data.kpis.map((kpi) => {
              const stats = getKpiStats(kpi, data.entries);
              const rawVal = values[kpi.id] ?? '';
              const parsedVal = rawVal.trim() !== '' ? Number(rawVal) : null;
              const liveRag =
                parsedVal !== null && !Number.isNaN(parsedVal)
                  ? evaluateRagStatus(kpi, parsedVal)
                  : stats.rag;

              return (
                <tr key={kpi.id} className="hover:bg-slate-800/30">
                  <td className="px-4 py-3">
                    <div className="font-medium text-white">{kpi.name}</div>
                    <div className="text-[11px] text-slate-400">
                      {PILLAR_META[kpi.pillar].shortLabel} · {kpi.unit}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-400">
                    {formatKpiValue(stats.latest, kpi.unit)}
                  </td>
                  <td className="px-4 py-3 text-xs text-emerald-300">
                    {formatKpiValue(kpi.target, kpi.unit)}
                  </td>
                  <td className="px-4 py-3">
                    <input
                      type="number"
                      step="any"
                      value={rawVal}
                      onChange={(e) =>
                        setValues((prev) => ({ ...prev, [kpi.id]: e.target.value }))
                      }
                      placeholder={stats.latest !== null ? String(stats.latest) : 'Enter value'}
                      className="w-28 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
                    />
                  </td>
                  <td className="px-4 py-3">
                    <RagBadge status={liveRag} />
                  </td>
                  <td className="px-4 py-3">
                    <input
                      type="text"
                      value={notes[kpi.id] ?? ''}
                      onChange={(e) =>
                        setNotes((prev) => ({ ...prev, [kpi.id]: e.target.value }))
                      }
                      placeholder="Optional context..."
                      className="w-full min-w-[160px] rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white focus:border-indigo-500 focus:outline-none"
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </form>
  );
}
