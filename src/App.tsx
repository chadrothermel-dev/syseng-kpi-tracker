import { useEffect, useMemo, useState } from 'react';
import { BulkCheckIn } from './components/BulkCheckIn';
import { DataView } from './components/DataView';
import { KpiExplorer } from './components/KpiExplorer';
import { OverviewDashboard } from './components/OverviewDashboard';
import { ProjectsView } from './components/ProjectsView';
import { QuickLogModal } from './components/QuickLogModal';
import { ReportsView } from './components/ReportsView';
import { Sidebar, type NavTab } from './components/Sidebar';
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

  // Keyboard shortcut: 'N' opens Quick Log modal when not typing in an input
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        setQuickLogKpiId(undefined);
        setQuickLogOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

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
          {activeTab === 'overview' && (
            <OverviewDashboard
              data={data}
              onQuickLogForKpi={(id) => openQuickLogFor(id)}
              onNavigateToKpis={() => setActiveTab('kpis')}
              onNavigateToProjects={() => setActiveTab('projects')}
            />
          )}
          {activeTab === 'kpis' && (
            <KpiExplorer
              data={data}
              onQuickLogForKpi={(id) => openQuickLogFor(id)}
              onAddKpi={handleAddKpi}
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
