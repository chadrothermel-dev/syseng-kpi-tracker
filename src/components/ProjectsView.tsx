import { useState } from 'react';
import { CheckCircle2, Circle, Clock, Pencil, Plus, Trash2 } from 'lucide-react';
import type {
  AppData,
  ProjectStatus,
  SysEngProject,
  SysEngTask,
  TaskPriority,
  TaskStatus,
} from '../types/kpi';
import { Modal } from './Modal';

interface ProjectsViewProps {
  data: AppData;
  onAddProject: (project: Omit<SysEngProject, 'id'>) => void;
  onUpdateProject: (project: SysEngProject) => void;
  onDeleteProject: (projectId: string) => void;
  onAddTask: (task: Omit<SysEngTask, 'id'>) => void;
  onUpdateTask: (task: SysEngTask) => void;
  onToggleTaskStatus: (taskId: string) => void;
  onDeleteTask: (taskId: string) => void;
}

const STATUS_BADGE: Record<ProjectStatus, string> = {
  'on-track': 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  'at-risk': 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  delayed: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  completed: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
};

const PRIORITY_BADGE: Record<TaskPriority, string> = {
  critical: 'text-rose-300 bg-rose-500/15',
  high: 'text-amber-300 bg-amber-500/15',
  medium: 'text-sky-300 bg-sky-500/15',
  low: 'text-slate-300 bg-slate-700/40',
};

export function ProjectsView({
  data,
  onAddProject,
  onUpdateProject,
  onDeleteProject,
  onAddTask,
  onUpdateTask,
  onToggleTaskStatus,
  onDeleteTask,
}: ProjectsViewProps) {
  const [showProjModal, setShowProjModal] = useState(false);
  const [editingProject, setEditingProject] = useState<SysEngProject | null>(null);
  const [confirmDeleteProjId, setConfirmDeleteProjId] = useState<string | null>(null);
  const [taskModalProjectId, setTaskModalProjectId] = useState<string | null>(null);
  const [editingTask, setEditingTask] = useState<SysEngTask | null>(null);

  // Project form
  const [pName, setPName] = useState('');
  const [pCategory, setPCategory] = useState('Cloud & Infra');
  const [pStatus, setPStatus] = useState<ProjectStatus>('on-track');
  const [pOwner, setPOwner] = useState('Chad R.');
  const [pTargetDate, setPTargetDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [pBudget, setPBudget] = useState('80');
  const [pActual, setPActual] = useState('0');
  const [pDesc, setPDesc] = useState('');

  // Task form
  const [tTitle, setTTitle] = useState('');
  const [tPriority, setTPriority] = useState<TaskPriority>('medium');
  const [tDue, setTDue] = useState(() => new Date().toISOString().slice(0, 10));
  const [tSaved, setTSaved] = useState('4');

  const openCreateProjectModal = () => {
    setEditingProject(null);
    setPName('');
    setPCategory('Cloud & Infra');
    setPStatus('on-track');
    setPOwner('Chad R.');
    setPTargetDate(new Date().toISOString().slice(0, 10));
    setPBudget('80');
    setPActual('0');
    setPDesc('');
    setShowProjModal(true);
  };

  const openEditProjectModal = (proj: SysEngProject) => {
    setEditingProject(proj);
    setPName(proj.name);
    setPCategory(proj.category);
    setPStatus(proj.status);
    setPOwner(proj.owner);
    setPTargetDate(proj.targetDate);
    setPBudget(String(proj.budgetHours));
    setPActual(String(proj.actualHours));
    setPDesc(proj.description);
    setShowProjModal(true);
  };

  const handleSaveProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pName.trim()) return;
    if (editingProject) {
      onUpdateProject({
        ...editingProject,
        name: pName.trim(),
        category: pCategory.trim() || 'Infrastructure',
        status: pStatus,
        owner: pOwner.trim() || 'Owner',
        targetDate: pTargetDate,
        progress: pStatus === 'completed' ? 100 : editingProject.progress,
        budgetHours: Math.max(0, Number(pBudget) || 0),
        actualHours: Math.max(0, Number(pActual) || 0),
        description: pDesc.trim() || 'Systems Engineering initiative',
      });
    } else {
      onAddProject({
        name: pName.trim(),
        category: pCategory.trim() || 'Infrastructure',
        status: pStatus,
        owner: pOwner.trim() || 'Owner',
        targetDate: pTargetDate,
        progress: pStatus === 'completed' ? 100 : 0,
        budgetHours: Math.max(0, Number(pBudget) || 40),
        actualHours: Math.max(0, Number(pActual) || 0),
        description: pDesc.trim() || 'Systems Engineering initiative',
      });
    }
    setShowProjModal(false);
    setEditingProject(null);
  };

  const openCreateTaskModal = (projectId: string) => {
    setEditingTask(null);
    setTTitle('');
    setTPriority('medium');
    setTDue(new Date().toISOString().slice(0, 10));
    setTSaved('4');
    setTaskModalProjectId(projectId);
  };

  const openEditTaskModal = (task: SysEngTask) => {
    setEditingTask(task);
    setTTitle(task.title);
    setTPriority(task.priority);
    setTDue(task.dueDate);
    setTSaved(String(task.hoursSavedEstimate));
    setTaskModalProjectId(task.projectId);
  };

  const handleSaveTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskModalProjectId || !tTitle.trim()) return;
    if (editingTask) {
      onUpdateTask({
        ...editingTask,
        title: tTitle.trim(),
        priority: tPriority,
        dueDate: tDue,
        hoursSavedEstimate: Math.max(0, Number(tSaved) || 0),
      });
    } else {
      onAddTask({
        projectId: taskModalProjectId,
        title: tTitle.trim(),
        status: 'todo',
        priority: tPriority,
        dueDate: tDue,
        hoursSavedEstimate: Math.max(0, Number(tSaved) || 0),
      });
    }
    setTTitle('');
    setEditingTask(null);
    setTaskModalProjectId(null);
  };

  const taskIcon = (status: TaskStatus) => {
    if (status === 'done') return <CheckCircle2 className="h-4 w-4 text-emerald-400" />;
    if (status === 'in-progress') return <Clock className="h-4 w-4 text-indigo-400" />;
    if (status === 'blocked') return <Circle className="h-4 w-4 text-rose-400" />;
    return <Circle className="h-4 w-4 text-slate-500" />;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Projects & Systems Engineering Tasks
          </h1>
          <p className="text-sm text-slate-400">
            Track infrastructure initiatives, milestone progress, budget hours, and automation ROI.
          </p>
        </div>
        <button
          onClick={openCreateProjectModal}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-indigo-500"
        >
          <Plus className="h-4 w-4" />
          New Project
        </button>
      </div>

      {data.projects.length === 0 ? (
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-8 text-center text-sm text-slate-400">
          No projects yet. Click <span className="text-white">New Project</span> to start tracking.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {data.projects.map((proj) => {
            const pTasks = data.tasks.filter((t) => t.projectId === proj.id);
            const doneCount = pTasks.filter((t) => t.status === 'done').length;

            return (
              <div
                key={proj.id}
                className="flex flex-col rounded-xl border border-slate-800 bg-slate-900/70 p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-slate-800 px-2 py-0.5 text-[11px] font-medium text-slate-300">
                        {proj.category}
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase ${STATUS_BADGE[proj.status]}`}
                      >
                        {proj.status.replace('-', ' ')}
                      </span>
                    </div>
                    <h3 className="mt-2 text-lg font-semibold text-white">{proj.name}</h3>
                    <p className="mt-1 text-xs text-slate-400">{proj.description}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditProjectModal(proj)}
                      className="rounded p-1 text-slate-500 hover:bg-slate-800 hover:text-indigo-300"
                      title="Edit project"
                      aria-label="Edit project"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    {confirmDeleteProjId === proj.id ? (
                      <div className="flex items-center gap-1 rounded border border-rose-500/40 bg-rose-500/10 px-1.5 py-0.5 text-[11px]">
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteProject(proj.id);
                            setConfirmDeleteProjId(null);
                          }}
                          className="font-semibold text-rose-300 hover:text-rose-200"
                        >
                          Delete
                        </button>
                        <span className="text-slate-600">/</span>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteProjId(null)}
                          className="text-slate-400 hover:text-slate-200"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteProjId(proj.id)}
                        className="rounded p-1 text-slate-500 hover:bg-slate-800 hover:text-rose-400"
                        title="Delete project"
                        aria-label="Delete project"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Progress + Status quick controls */}
                <div className="mt-4 space-y-2">
                  <div className="flex items-center justify-between text-xs text-slate-300">
                    <span>
                      Progress: <strong className="text-white">{proj.progress}%</strong> ({doneCount}/{pTasks.length} tasks)
                    </span>
                    <span className="text-slate-400">
                      Hours: {proj.actualHours}/{proj.budgetHours}h · Due {proj.targetDate}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-indigo-500 transition-all"
                      style={{ width: `${proj.progress}%` }}
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <label className="text-[11px] text-slate-400">Status:</label>
                    <select
                      value={proj.status}
                      onChange={(e) =>
                        onUpdateProject({
                          ...proj,
                          status: e.target.value as ProjectStatus,
                          progress: e.target.value === 'completed' ? 100 : proj.progress,
                        })
                      }
                      className="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-white"
                    >
                      <option value="on-track">On Track</option>
                      <option value="at-risk">At Risk</option>
                      <option value="delayed">Delayed</option>
                      <option value="completed">Completed</option>
                    </select>
                    <label className="ml-2 text-[11px] text-slate-400">Progress %:</label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={proj.progress}
                      onChange={(e) =>
                        onUpdateProject({
                          ...proj,
                          progress: Math.min(100, Math.max(0, Number(e.target.value) || 0)),
                        })
                      }
                      className="w-16 rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-white"
                    />
                  </div>
                </div>

                {/* Tasks List */}
                <div className="mt-4 border-t border-slate-800 pt-3">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Tasks
                    </span>
                    <button
                      onClick={() => openCreateTaskModal(proj.id)}
                      className="text-xs font-medium text-indigo-400 hover:text-indigo-300"
                    >
                      + Add Task
                    </button>
                  </div>
                  {pTasks.length === 0 ? (
                    <p className="text-xs text-slate-500">No tasks added yet.</p>
                  ) : (
                    <div className="space-y-1.5">
                      {pTasks.map((task) => (
                        <div
                          key={task.id}
                          className="flex items-center justify-between gap-2 rounded-lg border border-slate-800/80 bg-slate-950/60 px-3 py-2 text-xs"
                        >
                          <button
                            onClick={() => onToggleTaskStatus(task.id)}
                            className="flex min-w-0 flex-1 items-center gap-2 text-left"
                            title="Click to cycle status (todo -> in-progress -> done)"
                          >
                            {taskIcon(task.status)}
                            <span
                              className={`truncate ${
                                task.status === 'done'
                                  ? 'text-slate-500 line-through'
                                  : 'text-slate-200'
                              }`}
                            >
                              {task.title}
                            </span>
                          </button>
                          <div className="flex shrink-0 items-center gap-2">
                            <span
                              className={`rounded px-1.5 py-0.5 text-[10px] font-medium uppercase ${PRIORITY_BADGE[task.priority]}`}
                            >
                              {task.priority}
                            </span>
                            {task.hoursSavedEstimate > 0 && (
                              <span className="text-[11px] text-emerald-400">
                                +{task.hoursSavedEstimate}h
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => openEditTaskModal(task)}
                              className="text-slate-500 hover:text-indigo-300"
                              title="Edit task"
                              aria-label="Edit task"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteTask(task.id)}
                              className="text-slate-500 hover:text-rose-400"
                              title="Delete task"
                              aria-label="Delete task"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Project Modal */}
      {showProjModal && (
        <Modal
          title={editingProject ? 'Edit Project' : 'New Systems Engineering Project'}
          onClose={() => {
            setShowProjModal(false);
            setEditingProject(null);
          }}
        >
            <form onSubmit={handleSaveProject} className="space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">Project Name</label>
                <input
                  required
                  value={pName}
                  onChange={(e) => setPName(e.target.value)}
                  placeholder="e.g. Entra ID Passkey Rollout"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">Category</label>
                  <input
                    value={pCategory}
                    onChange={(e) => setPCategory(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">Status</label>
                  <select
                    value={pStatus}
                    onChange={(e) => setPStatus(e.target.value as ProjectStatus)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                  >
                    <option value="on-track">On Track</option>
                    <option value="at-risk">At Risk</option>
                    <option value="delayed">Delayed</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">Owner</label>
                  <input
                    value={pOwner}
                    onChange={(e) => setPOwner(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">Target Date</label>
                  <input
                    type="date"
                    value={pTargetDate}
                    onChange={(e) => setPTargetDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-2 text-xs text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">Budget Hrs</label>
                  <input
                    type="number"
                    min={0}
                    value={pBudget}
                    onChange={(e) => setPBudget(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">Actual Hrs</label>
                  <input
                    type="number"
                    min={0}
                    value={pActual}
                    onChange={(e) => setPActual(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">Description</label>
                <textarea
                  rows={2}
                  value={pDesc}
                  onChange={(e) => setPDesc(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowProjModal(false);
                    setEditingProject(null);
                  }}
                  className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white"
                >
                  {editingProject ? 'Save Changes' : 'Create Project'}
                </button>
              </div>
            </form>
        </Modal>
      )}

      {/* Create / Edit Task Modal */}
      {taskModalProjectId && (
        <Modal
          title={editingTask ? 'Edit Project Task' : 'Add Project Task'}
          onClose={() => {
            setTaskModalProjectId(null);
            setEditingTask(null);
          }}
        >
            <form onSubmit={handleSaveTask} className="space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">Task Title</label>
                <input
                  required
                  autoFocus
                  value={tTitle}
                  onChange={(e) => setTTitle(e.target.value)}
                  placeholder="e.g. Automate Terraform drift check in GitHub Actions"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">Priority</label>
                  <select
                    value={tPriority}
                    onChange={(e) => setTPriority(e.target.value as TaskPriority)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-2 text-xs text-white"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">Due Date</label>
                  <input
                    type="date"
                    value={tDue}
                    onChange={(e) => setTDue(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">Hrs Saved</label>
                  <input
                    type="number"
                    min={0}
                    value={tSaved}
                    onChange={(e) => setTSaved(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setTaskModalProjectId(null);
                    setEditingTask(null);
                  }}
                  className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white"
                >
                  {editingTask ? 'Save Changes' : 'Add Task'}
                </button>
              </div>
            </form>
        </Modal>
      )}
    </div>
  );
}
