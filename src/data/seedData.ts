import type { AppData, KpiDefinition, KpiEntry, SysEngProject, SysEngTask } from '../types/kpi';

const DEFAULT_KPIS: KpiDefinition[] = [
  // Pillar A: DORA & Delivery
  {
    id: 'kpi-df',
    name: 'Deployment Frequency',
    pillar: 'dora',
    description: 'Successful production infrastructure/code deployments per week.',
    unit: '/wk',
    direction: 'higher-better',
    target: 7,
    warningThreshold: 3,
    doraKey: 'df',
  },
  {
    id: 'kpi-lt',
    name: 'Lead Time for Changes',
    pillar: 'dora',
    description: 'Median hours from commit/change approval to production deployment.',
    unit: 'hrs',
    direction: 'lower-better',
    target: 24,
    warningThreshold: 72,
    doraKey: 'lt',
  },
  {
    id: 'kpi-cfr',
    name: 'Change Failure Rate',
    pillar: 'dora',
    description: 'Percentage of deployments causing degraded service, rollback, or hotfix.',
    unit: '%',
    direction: 'lower-better',
    target: 5,
    warningThreshold: 12,
    doraKey: 'cfr',
  },
  {
    id: 'kpi-mttr',
    name: 'Mean Time to Restore (MTTR)',
    pillar: 'dora',
    description: 'Median minutes required to restore normal service after a P1/P2 incident.',
    unit: 'min',
    direction: 'lower-better',
    target: 45,
    warningThreshold: 120,
    doraKey: 'mttr',
  },

  // Pillar B: SRE & Reliability
  {
    id: 'kpi-uptime',
    name: 'Core Infra Availability',
    pillar: 'sre',
    description: 'Monthly uptime SLA across tier-1 production workloads and identity services.',
    unit: '%',
    direction: 'higher-better',
    target: 99.95,
    warningThreshold: 99.8,
  },
  {
    id: 'kpi-err-budget',
    name: 'SLO Error Budget Remaining',
    pillar: 'sre',
    description: 'Percentage of monthly error budget still available for releases.',
    unit: '%',
    direction: 'higher-better',
    target: 70,
    warningThreshold: 35,
  },
  {
    id: 'kpi-alert-noise',
    name: 'Actionable Alert Ratio',
    pillar: 'sre',
    description: 'Percentage of paged alerts that required real engineering intervention.',
    unit: '%',
    direction: 'higher-better',
    target: 85,
    warningThreshold: 65,
  },

  // Pillar C: ITIL & Security Ops
  {
    id: 'kpi-patch-cis',
    name: 'Patch & CIS Compliance',
    pillar: 'itil',
    description: 'Percentage of fleet servers compliant with critical patches & CIS baselines.',
    unit: '%',
    direction: 'higher-better',
    target: 98,
    warningThreshold: 92,
  },
  {
    id: 'kpi-toil-saved',
    name: 'Automation Toil Hours Saved',
    pillar: 'itil',
    description: 'Estimated engineering hours eliminated weekly via scripts, IaC, and runbooks.',
    unit: 'hrs',
    direction: 'higher-better',
    target: 12,
    warningThreshold: 6,
  },
  {
    id: 'kpi-sla-inc',
    name: 'Incident SLA Compliance',
    pillar: 'itil',
    description: 'Percentage of P1-P3 incidents acknowledged and resolved within SLA.',
    unit: '%',
    direction: 'higher-better',
    target: 96,
    warningThreshold: 90,
  },

  // Pillar D: Project & Portfolio
  {
    id: 'kpi-milestone',
    name: 'Milestone On-Time Delivery',
    pillar: 'project',
    description: 'Percentage of committed project milestones delivered by target date.',
    unit: '%',
    direction: 'higher-better',
    target: 90,
    warningThreshold: 75,
  },
  {
    id: 'kpi-planned-done',
    name: 'Sprint Planned-to-Done Ratio',
    pillar: 'project',
    description: 'Percentage of committed sprint/cycle SysEng tasks completed.',
    unit: '%',
    direction: 'higher-better',
    target: 85,
    warningThreshold: 70,
  },
];

const DEFAULT_PROJECTS: SysEngProject[] = [
  {
    id: 'proj-az-lz',
    name: 'Azure Landing Zone & Hub-Spoke',
    category: 'Cloud & Infra',
    status: 'on-track',
    owner: 'Chad R.',
    targetDate: '2027-01-30',
    progress: 72,
    budgetHours: 160,
    actualHours: 112,
    description: 'Bicep-driven hub-spoke VNet, Private Endpoints, Azure Firewall, and policy guardrails.',
  },
  {
    id: 'proj-vsphere-8',
    name: 'vSphere 8.0 Upgrade & CIS Hardening',
    category: 'Virtualization',
    status: 'at-risk',
    owner: 'Chad R.',
    targetDate: '2027-01-15',
    progress: 58,
    budgetHours: 120,
    actualHours: 94,
    description: 'Rolling ESXi 8.0 U3 host upgrades, vCenter HA validation, and PowerCLI CIS remediation.',
  },
  {
    id: 'proj-sentinel-cribl',
    name: 'Sentinel & Cribl Ingestion Optimization',
    category: 'Observability & SecOps',
    status: 'on-track',
    owner: 'Chad R.',
    targetDate: '2027-02-14',
    progress: 81,
    budgetHours: 90,
    actualHours: 68,
    description: 'Filter noisy firewall/Windows events in Cribl Stream before Microsoft Sentinel ingestion.',
  },
  {
    id: 'proj-auto-patch',
    name: 'Zero-Touch Patching & Drift Remediation',
    category: 'Automation & IaC',
    status: 'completed',
    owner: 'Chad R.',
    targetDate: '2026-12-10',
    progress: 100,
    budgetHours: 64,
    actualHours: 58,
    description: 'Ansible + Azure Update Manager rings with automated pre/post health checks.',
  },
];

const DEFAULT_TASKS: SysEngTask[] = [
  {
    id: 'task-1',
    projectId: 'proj-az-lz',
    title: 'Deploy Private DNS Resolver & Hub Peering via Bicep',
    status: 'done',
    priority: 'high',
    dueDate: '2026-12-12',
    hoursSavedEstimate: 6,
    completedAt: '2026-12-11',
  },
  {
    id: 'task-2',
    projectId: 'proj-az-lz',
    title: 'Enforce Zero Trust Conditional Access for Break-Glass & PIM',
    status: 'in-progress',
    priority: 'critical',
    dueDate: '2026-12-22',
    hoursSavedEstimate: 4,
  },
  {
    id: 'task-3',
    projectId: 'proj-vsphere-8',
    title: 'Remediate remaining ESXi VIB baseline drift on Cluster-02',
    status: 'blocked',
    priority: 'high',
    dueDate: '2026-12-20',
    hoursSavedEstimate: 8,
  },
  {
    id: 'task-4',
    projectId: 'proj-sentinel-cribl',
    title: 'Route noisy DNS/4624 logs to Auxiliary tier (35% cost drop)',
    status: 'done',
    priority: 'high',
    dueDate: '2026-12-14',
    hoursSavedEstimate: 10,
    completedAt: '2026-12-13',
  },
  {
    id: 'task-5',
    projectId: 'proj-sentinel-cribl',
    title: 'Validate ASIM parsers for Palo Alto & Entra ID',
    status: 'todo',
    priority: 'medium',
    dueDate: '2026-12-28',
    hoursSavedEstimate: 5,
  },
  {
    id: 'task-6',
    projectId: 'proj-auto-patch',
    title: 'Publish PowerShell CIS compliance HTML/CSV reporter',
    status: 'done',
    priority: 'medium',
    dueDate: '2026-12-08',
    hoursSavedEstimate: 12,
    completedAt: '2026-12-08',
  },
];

// 8 weekly snapshots ending 2026-12-18
const WEEKLY_SERIES: Record<string, number[]> = {
  'kpi-df': [4, 5, 5, 6, 7, 6, 8, 9],
  'kpi-lt': [42, 38, 34, 31, 28, 25, 22, 19],
  'kpi-cfr': [11.5, 9.8, 8.2, 7.5, 6.0, 5.4, 4.8, 4.2],
  'kpi-mttr': [95, 82, 70, 64, 55, 48, 41, 36],
  'kpi-uptime': [99.89, 99.91, 99.92, 99.94, 99.95, 99.96, 99.97, 99.98],
  'kpi-err-budget': [52, 58, 63, 68, 72, 76, 81, 84],
  'kpi-alert-noise': [61, 66, 70, 74, 79, 82, 85, 88],
  'kpi-patch-cis': [89.5, 91.2, 93.0, 94.6, 95.8, 96.9, 97.4, 98.2],
  'kpi-toil-saved': [5.5, 6.5, 8.0, 9.5, 10.5, 12.0, 13.5, 15.0],
  'kpi-sla-inc': [91, 92, 93.5, 94, 95.2, 96.0, 96.5, 97.2],
  'kpi-milestone': [78, 80, 82, 85, 84, 88, 90, 92],
  'kpi-planned-done': [72, 75, 79, 81, 83, 84, 86, 88],
};

const SNAPSHOT_DATES = [
  '2026-10-30',
  '2026-11-06',
  '2026-11-13',
  '2026-11-20',
  '2026-11-27',
  '2026-12-04',
  '2026-12-11',
  '2026-12-18',
];

function buildSeedEntries(): KpiEntry[] {
  const entries: KpiEntry[] = [];
  for (const [kpiId, values] of Object.entries(WEEKLY_SERIES)) {
    values.forEach((value, idx) => {
      const date = SNAPSHOT_DATES[idx];
      entries.push({
        id: `seed-${kpiId}-${idx}`,
        kpiId,
        value,
        date,
        note: idx === values.length - 1 ? 'Weekly engineering review snapshot' : undefined,
        createdAt: `${date}T16:00:00.000Z`,
      });
    });
  }
  return entries;
}

export function createSeedData(): AppData {
  return {
    version: 1,
    kpis: DEFAULT_KPIS.map((k) => ({ ...k })),
    entries: buildSeedEntries(),
    projects: DEFAULT_PROJECTS.map((p) => ({ ...p })),
    tasks: DEFAULT_TASKS.map((t) => ({ ...t })),
    lastUpdated: new Date().toISOString(),
  };
}

export function createEmptyData(): AppData {
  return {
    version: 1,
    kpis: DEFAULT_KPIS.map((k) => ({ ...k })),
    entries: [],
    projects: [],
    tasks: [],
    lastUpdated: new Date().toISOString(),
  };
}
