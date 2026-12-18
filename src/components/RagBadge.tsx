import type { RagStatus } from '../types/kpi';
import type { DoraTier } from '../utils/kpiMath';

export function RagBadge({ status }: { status: RagStatus }) {
  const styles: Record<RagStatus, string> = {
    green: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    amber: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    red: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    none: 'bg-slate-700/40 text-slate-400 border-slate-600/40',
  };
  const labels: Record<RagStatus, string> = {
    green: 'On Target',
    amber: 'Warning',
    red: 'At Risk',
    none: 'No Data',
  };
  const dot: Record<RagStatus, string> = {
    green: 'bg-emerald-400',
    amber: 'bg-amber-400',
    red: 'bg-rose-400',
    none: 'bg-slate-500',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${styles[status]}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dot[status]}`} />
      {labels[status]}
    </span>
  );
}

export function DoraTierBadge({ tier }: { tier: DoraTier }) {
  const styles: Record<DoraTier, string> = {
    Elite: 'bg-indigo-500/20 text-indigo-200 border-indigo-400/40',
    High: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40',
    Medium: 'bg-amber-500/20 text-amber-200 border-amber-400/40',
    Low: 'bg-rose-500/20 text-rose-200 border-rose-400/40',
    'Insufficient Data': 'bg-slate-700/40 text-slate-300 border-slate-600/40',
  };

  return (
    <span
      className={`inline-flex items-center rounded-md border px-2.5 py-1 text-xs font-semibold tracking-wide uppercase ${styles[tier]}`}
    >
      {tier}
    </span>
  );
}
