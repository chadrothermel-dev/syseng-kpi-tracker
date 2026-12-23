import {
  Activity,
  BarChart3,
  Database,
  FileBarChart2,
  FolderKanban,
  LayoutDashboard,
  Plus,
  TableProperties,
  TrendingUp,
} from 'lucide-react';

export type NavTab = 'overview' | 'status' | 'kpis' | 'checkin' | 'projects' | 'reports' | 'data';

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onOpenQuickLog: () => void;
  atRiskCount: number;
  dbPath?: string | null;
}

const NAV_ITEMS: { id: NavTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'status', label: 'Status Dashboard', icon: BarChart3 },
  { id: 'kpis', label: 'KPIs & Trends', icon: TrendingUp },
  { id: 'checkin', label: 'Weekly Check-In', icon: TableProperties },
  { id: 'projects', label: 'Projects & Tasks', icon: FolderKanban },
  { id: 'reports', label: 'Reports & Export', icon: FileBarChart2 },
  { id: 'data', label: 'Import & Backup', icon: Database },
];

export function Sidebar({ activeTab, onSelectTab, onOpenQuickLog, atRiskCount, dbPath }: SidebarProps) {
  return (
    <aside className="no-print flex w-full flex-col border-b border-slate-800 bg-slate-900/90 md:w-64 md:shrink-0 md:border-r md:border-b-0">
      <div className="flex items-center justify-between px-5 py-4 md:border-b md:border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-lg shadow-indigo-500/20">
            <Activity className="h-5 w-5" />
          </div>
          <div>
            <div className="text-sm font-bold tracking-tight text-white">SysEng KPI Studio</div>
            <div className="text-[11px] text-slate-400">DORA · SRE · ITIL · Projects</div>
          </div>
        </div>
      </div>

      <div className="px-4 py-3">
        <button
          onClick={onOpenQuickLog}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-3.5 py-2.5 text-sm font-semibold text-white shadow-md shadow-indigo-600/20 transition hover:bg-indigo-500 active:scale-[0.99]"
        >
          <Plus className="h-4 w-4" />
          <span>Log KPI Entry</span>
          <kbd className="ml-auto hidden rounded bg-indigo-700/80 px-1.5 py-0.5 text-[10px] font-medium text-indigo-100 md:inline">
            N
          </kbd>
        </button>
      </div>

      <nav className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-1 md:flex-col md:overflow-visible md:py-2">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onSelectTab(item.id)}
              className={`flex shrink-0 items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                active
                  ? 'bg-slate-800 text-white shadow-sm'
                  : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
              }`}
            >
              <Icon className={`h-4 w-4 ${active ? 'text-indigo-400' : 'text-slate-400'}`} />
              <span>{item.label}</span>
              {item.id === 'kpis' && atRiskCount > 0 && (
                <span className="ml-auto rounded-full bg-rose-500/20 px-2 py-0.5 text-[11px] font-semibold text-rose-300">
                  {atRiskCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="hidden border-t border-slate-800 px-5 py-3 text-[11px] text-slate-500 md:block">
        <div>{dbPath ? 'Local SQLite Database' : 'Local-First Browser Storage'}</div>
        <div className="truncate text-slate-400" title={dbPath ?? undefined}>
          {dbPath ? 'syseng-kpi.db · Export anytime' : 'Zero-backend · Export anytime'}
        </div>
      </div>
    </aside>
  );
}
