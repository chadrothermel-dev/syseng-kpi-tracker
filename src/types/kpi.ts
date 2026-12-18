export type KpiPillar = 'dora' | 'sre' | 'itil' | 'project';

export type KpiDirection = 'higher-better' | 'lower-better';

export type RagStatus = 'green' | 'amber' | 'red' | 'none';

export type DoraKey = 'df' | 'lt' | 'cfr' | 'mttr';

export interface KpiDefinition {
  id: string;
  name: string;
  pillar: KpiPillar;
  description: string;
  unit: string;
  direction: KpiDirection;
  target: number;
  warningThreshold: number;
  projectId?: string;
  doraKey?: DoraKey;
}

export interface KpiEntry {
  id: string;
  kpiId: string;
  value: number;
  date: string; // YYYY-MM-DD
  note?: string;
  projectId?: string;
  createdAt: string;
}

export type ProjectStatus = 'on-track' | 'at-risk' | 'delayed' | 'completed';

export interface SysEngProject {
  id: string;
  name: string;
  category: string;
  status: ProjectStatus;
  owner: string;
  targetDate: string; // YYYY-MM-DD
  progress: number; // 0-100
  budgetHours: number;
  actualHours: number;
  description: string;
}

export type TaskStatus = 'todo' | 'in-progress' | 'done' | 'blocked';
export type TaskPriority = 'low' | 'medium' | 'high' | 'critical';

export interface SysEngTask {
  id: string;
  projectId: string;
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string; // YYYY-MM-DD
  hoursSavedEstimate: number;
  completedAt?: string;
}

export interface AppData {
  version: number;
  kpis: KpiDefinition[];
  entries: KpiEntry[];
  projects: SysEngProject[];
  tasks: SysEngTask[];
  lastUpdated: string;
}

export const PILLAR_META: Record<
  KpiPillar,
  { label: string; shortLabel: string; description: string; accent: string }
> = {
  dora: {
    label: 'DORA & Delivery',
    shortLabel: 'DORA',
    description: 'Deployment velocity, lead time, change failure rate, and recovery speed.',
    accent: '#6366f1',
  },
  sre: {
    label: 'SRE & Reliability',
    shortLabel: 'SRE',
    description: 'System availability, SLO error budgets, MTBF, and alert signal quality.',
    accent: '#10b981',
  },
  itil: {
    label: 'ITIL & Security Ops',
    shortLabel: 'ITIL/Sec',
    description: 'Change governance, patch/CIS compliance, SLA adherence, and toil automation.',
    accent: '#0ea5e9',
  },
  project: {
    label: 'Project & Portfolio',
    shortLabel: 'Projects',
    description: 'Milestone predictability, schedule/budget variance, and backlog throughput.',
    accent: '#f59e0b',
  },
};
