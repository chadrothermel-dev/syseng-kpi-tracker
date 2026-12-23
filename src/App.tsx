import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { QuickLogModal } from './components/QuickLogModal';
import { Sidebar, type NavTab } from './components/Sidebar';

const OverviewDashboard = lazy(() =>
  import('./components/OverviewDashboard').then((m) => ({ default: m.OverviewDashboard }))
);
const StatusDashboard = lazy(() =>
  import('./components/StatusDashboard').then((m) => ({ default: m.StatusDashboard }))
);
const KpiExplorer = lazy(() =>
  import('./components/KpiExplorer').then((m) => ({ default: m.KpiExplorer }))
);
const BulkCheckIn = lazy(() =>
  import('./components/BulkCheckIn').then((m) => ({ default: m.BulkCheckIn }))
);
const ProjectsView = lazy(() =>
  import('./components/ProjectsView').then((m) => ({ default: m.ProjectsView }))
);
const ReportsView = lazy(() =>
  import('./components/ReportsView').then((m) => ({ default: m.ReportsView }))
);
const DataView = lazy(() =>
  import('./components/DataView').then((m) => ({ default: m.DataView }))
);
import type {
  AppData,
  KpiDefinition,
  KpiEntry,
  SysEngProject,
  SysEngTask,
  TaskStatus,
} from './types/kpi';
import { calculateOverallHealth } from './utils/kpiMath';
import {
  clearAllEntriesAndProjects,
  isDesktopDbAvailable,
  loadAppData,
  loadAppDataAsync,
  resetToSeedData,
  saveAppData,
} from './utils/storage';

export function App() {
  const [data, setData] = useState<AppData>(() => loadAppData());
  const [dbReady, setDbReady] = useState(() => !isDesktopDbAvailable());
  const [dbPath, setDbPath] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [quickLogOpen, setQuickLogOpen] = useState(false);
  const [quickLogKpiId, setQuickLogKpiId] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (!isDesktopDbAvailable()) return;
    let cancelled = false;
    loadAppDataAsync().then((loaded) => {
      if (!cancelled) {
        setData(loaded);
        setDbReady(true);
      }
    });
    window.sysengDb?.getDbPath().then((p) => {
      if (!cancelled) setDbPath(p);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!dbReady) return;
    saveAppData(data);
  }, [data, dbReady]);

  // Keyboard shortcut: 'N' opens Quick Log modal when not typing in an input or inside a dialog
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (quickLogOpen || document.querySelector('[role="dialog"]')) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) return;
      if (e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        setQuickLogKpiId(undefined);
        setQuickLogOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [quickLogOpen]);

  const health = useMemo(
    () => calculateOverallHealth(data.kpis, data.entries),
    [data.kpis, data.entries]
  );

  const openQuickLogFor = (kpiId?: string) => {
    setQuickLogKpiId(kpiId);
    setQuickLogOpen(true);
  };

  const handleAddEntry = (entry: Omit<KpiEntry, 'id' | 'createdAt'>) => {
    const next: KpiEntry = {
      ...entry,
      id: `entry-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date().toISOString(),
    };
    setData((prev) => ({ ...prev, entries: [...prev.entries, next] }));
  };

  const handleBulkEntries = (entries: Omit<KpiEntry, 'id' | 'createdAt'>[]) => {
    const now = new Date().toISOString();
    const created: KpiEntry[] = entries.map((e, i) => ({
      ...e,
      id: `bulk-${Date.now()}-${i}`,
      createdAt: now,
    }));
    setData((prev) => ({ ...prev, entries: [...prev.entries, ...created] }));
  };

  const handleDeleteEntry = (entryId: string) => {
    setData((prev) => ({
      ...prev,
      entries: prev.entries.filter((e) => e.id !== entryId),
    }));
  };

  const handleAddKpi = (kpi: Omit<KpiDefinition, 'id'>) => {
    const next: KpiDefinition = {
      ...kpi,
      id: `kpi-custom-${Date.now()}`,
    };
    setData((prev) => ({ ...prev, kpis: [...prev.kpis, next] }));
  };

  const handleUpdateKpi = (updated: KpiDefinition) => {
    setData((prev) => ({
      ...prev,
      kpis: prev.kpis.map((k) => (k.id === updated.id ? updated : k)),
    }));
  };

  const handleDeleteKpi = (kpiId: string) => {
    setData((prev) => ({
      ...prev,
      kpis: prev.kpis.filter((k) => k.id !== kpiId),
      entries: prev.entries.filter((e) => e.kpiId !== kpiId),
    }));
  };

  const handleAddProject = (project: Omit<SysEngProject, 'id'>) => {
    const next: SysEngProject = {
      ...project,
      id: `proj-${Date.now()}`,
    };
    setData((prev) => ({ ...prev, projects: [...prev.projects, next] }));
  };

  const handleUpdateProject = (updated: SysEngProject) => {
    setData((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => (p.id === updated.id ? updated : p)),
    }));
  };

  const handleDeleteProject = (projectId: string) => {
    setData((prev) => ({
      ...prev,
      projects: prev.projects.filter((p) => p.id !== projectId),
      tasks: prev.tasks.filter((t) => t.projectId !== projectId),
    }));
  };

  const handleAddTask = (task: Omit<SysEngTask, 'id'>) => {
    const next: SysEngTask = {
      ...task,
      id: `task-${Date.now()}`,
    };
    setData((prev) => ({ ...prev, tasks: [...prev.tasks, next] }));
  };

  const handleUpdateTask = (updated: SysEngTask) => {
    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === updated.id ? updated : t)),
    }));
  };

  const handleToggleTaskStatus = (taskId: string) => {
    const order: TaskStatus[] = ['todo', 'in-progress', 'done', 'blocked'];
    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => {
        if (t.id !== taskId) return t;
        const nextStatus = order[(order.indexOf(t.status) + 1) % order.length];
        return {
          ...t,
          status: nextStatus,
          completedAt: nextStatus === 'done' ? new Date().toISOString().slice(0, 10) : undefined,
        };
      }),
    }));
  };

  const handleDeleteTask = (taskId: string) => {
    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== taskId),
    }));
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-950 text-slate-100 md:flex-row">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenQuickLog={() => openQuickLogFor(undefined)}
        atRiskCount={health.red + health.amber}
        dbPath={dbPath}
      />

      <main className="flex-1 overflow-y-auto p-5 md:p-8">
        <div className="mx-auto max-w-7xl">
          <Suspense
            fallback={
              <div className="flex h-48 items-center justify-center text-sm text-slate-400">
                Loading view...
              </div>
            }
          >
            {activeTab === 'overview' && (
              <OverviewDashboard
                data={data}
                onQuickLogForKpi={(id) => openQuickLogFor(id)}
                onNavigateToKpis={() => setActiveTab('kpis')}
                onNavigateToProjects={() => setActiveTab('projects')}
              />
            )}
            {activeTab === 'status' && (
              <StatusDashboard
                data={data}
                onQuickLogForKpi={(id) => openQuickLogFor(id)}
                onNavigateToProjects={() => setActiveTab('projects')}
                onNavigateToKpis={() => setActiveTab('kpis')}
              />
            )}
            {activeTab === 'kpis' && (
              <KpiExplorer
                data={data}
                onQuickLogForKpi={(id) => openQuickLogFor(id)}
                onAddKpi={handleAddKpi}
                onUpdateKpi={handleUpdateKpi}
                onDeleteKpi={handleDeleteKpi}
                onDeleteEntry={handleDeleteEntry}
              />
            )}
            {activeTab === 'checkin' && (
              <BulkCheckIn data={data} onSaveBulkEntries={handleBulkEntries} />
            )}
            {activeTab === 'projects' && (
              <ProjectsView
                data={data}
                onAddProject={handleAddProject}
                onUpdateProject={handleUpdateProject}
                onDeleteProject={handleDeleteProject}
                onAddTask={handleAddTask}
                onUpdateTask={handleUpdateTask}
                onToggleTaskStatus={handleToggleTaskStatus}
                onDeleteTask={handleDeleteTask}
              />
            )}
            {activeTab === 'reports' && <ReportsView data={data} />}
            {activeTab === 'data' && (
              <DataView
                data={data}
                dbPath={dbPath}
                onImportJson={(next) => setData(next)}
                onImportCsvEntries={(entries) =>
                  setData((prev) => ({ ...prev, entries: [...prev.entries, ...entries] }))
                }
                onResetDemo={() => setData(resetToSeedData())}
                onClearAll={() => setData(clearAllEntriesAndProjects())}
              />
            )}
          </Suspense>
        </div>
      </main>

      {quickLogOpen && (
        <QuickLogModal
          kpis={data.kpis}
          projects={data.projects}
          initialKpiId={quickLogKpiId}
          onSave={handleAddEntry}
          onClose={() => setQuickLogOpen(false)}
        />
      )}
    </div>
  );
}

export default App;
