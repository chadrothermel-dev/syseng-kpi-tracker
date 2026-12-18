import { useState } from 'react';
import { X } from 'lucide-react';
import type { KpiDefinition, KpiEntry, SysEngProject } from '../types/kpi';
import { PILLAR_META } from '../types/kpi';
import { formatKpiValue } from '../utils/kpiMath';

interface QuickLogModalProps {
  kpis: KpiDefinition[];
  projects: SysEngProject[];
  initialKpiId?: string;
  onSave: (entry: Omit<KpiEntry, 'id' | 'createdAt'>) => void;
  onClose: () => void;
}

export function QuickLogModal({
  kpis,
  projects,
  initialKpiId,
  onSave,
  onClose,
}: QuickLogModalProps) {
  const [kpiId, setKpiId] = useState(initialKpiId || kpis[0]?.id || '');
  const [value, setValue] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [projectId, setProjectId] = useState('');
  const [note, setNote] = useState('');

  const selectedKpi = kpis.find((k) => k.id === kpiId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(value);
    if (!kpiId || Number.isNaN(num) || value.trim() === '') return;
    onSave({
      kpiId,
      value: num,
      date,
      projectId: projectId || undefined,
      note: note.trim() || undefined,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-white">Quick Log KPI Entry</h2>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">KPI Metric</label>
            <select
              value={kpiId}
              onChange={(e) => setKpiId(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
            >
              {kpis.map((k) => (
                <option key={k.id} value={k.id}>
                  [{PILLAR_META[k.pillar].shortLabel}] {k.name}
                </option>
              ))}
            </select>
            {selectedKpi && (
              <p className="mt-1.5 text-xs text-slate-400">
                Target: <span className="text-emerald-300">{formatKpiValue(selectedKpi.target, selectedKpi.unit)}</span>
                {' · '}
                {selectedKpi.direction === 'higher-better' ? 'Higher is better' : 'Lower is better'}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Value {selectedKpi ? `(${selectedKpi.unit})` : ''}
              </label>
              <input
                type="number"
                step="any"
                required
                autoFocus
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder="e.g. 99.95"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">Date</label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Linked Project (Optional)
            </label>
            <select
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
            >
              <option value="">None / Global</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Context / Note (Optional)
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Post-patch cycle, Cribl filter deployed..."
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-700 px-4 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500"
            >
              Save Entry
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
