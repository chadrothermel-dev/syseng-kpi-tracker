import type { KpiDefinition, KpiEntry, KpiPillar, RagStatus } from '../types/kpi';

export interface KpiStats {
  latest: number | null;
  latestDate: string | null;
  previous: number | null;
  delta: number | null;
  deltaPct: number | null;
  average: number | null;
  p50: number | null;
  min: number | null;
  max: number | null;
  rag: RagStatus;
  attainmentPct: number; // 0-100+
  isPositiveTrend: boolean | null;
  count: number;
}

/**
 * Evaluates Red/Amber/Green status for a KPI value against target and warning threshold.
 */
export function evaluateRagStatus(kpi: KpiDefinition, value: number | null): RagStatus {
  if (value === null || Number.isNaN(value)) return 'none';
  if (kpi.direction === 'higher-better') {
    if (value >= kpi.target) return 'green';
    if (value >= kpi.warningThreshold) return 'amber';
    return 'red';
  }
  if (value <= kpi.target) return 'green';
  if (value <= kpi.warningThreshold) return 'amber';
  return 'red';
}

/**
 * Computes median (p50) of a numeric array.
 */
export function computeMedian(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/**
 * Computes summary statistics and RAG status for a single KPI.
 */
export function getKpiStats(kpi: KpiDefinition, allEntries: KpiEntry[]): KpiStats {
  const entries = allEntries
    .filter((e) => e.kpiId === kpi.id)
    .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt));

  if (entries.length === 0) {
    return {
      latest: null,
      latestDate: null,
      previous: null,
      delta: null,
      deltaPct: null,
      average: null,
      p50: null,
      min: null,
      max: null,
      rag: 'none',
      attainmentPct: 0,
      isPositiveTrend: null,
      count: 0,
    };
  }

  const values = entries.map((e) => e.value);
  const latestEntry = entries[entries.length - 1];
  const latest = latestEntry.value;
  const previous = entries.length >= 2 ? entries[entries.length - 2].value : null;
  const delta = previous !== null ? latest - previous : null;
  const deltaPct =
    previous !== null && previous !== 0 ? ((latest - previous) / Math.abs(previous)) * 100 : null;

  const sum = values.reduce((acc, v) => acc + v, 0);
  const average = sum / values.length;
  const p50 = computeMedian(values);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const rag = evaluateRagStatus(kpi, latest);

  let attainmentPct = 0;
  if (kpi.direction === 'higher-better') {
    if (kpi.target > 0) {
      attainmentPct = Math.min(120, Math.max(0, (latest / kpi.target) * 100));
    } else {
      attainmentPct = latest >= kpi.target ? 100 : 0;
    }
  } else if (latest <= kpi.target) {
    attainmentPct = 100;
  } else if (kpi.target > 0) {
    attainmentPct = Math.min(120, Math.max(0, (kpi.target / latest) * 100));
  } else if (kpi.warningThreshold > 0) {
    // When target is 0 (e.g. zero incidents/vulnerabilities), scale smoothly against warningThreshold.
    attainmentPct = Math.min(99, Math.max(0, (1 - latest / (kpi.warningThreshold * 2)) * 100));
  } else {
    attainmentPct = 0;
  }

  const isPositiveTrend =
    delta === null ? null : kpi.direction === 'higher-better' ? delta >= 0 : delta <= 0;

  return {
    latest,
    latestDate: latestEntry.date,
    previous,
    delta,
    deltaPct,
    average,
    p50,
    min,
    max,
    rag,
    attainmentPct,
    isPositiveTrend,
    count: entries.length,
  };
}

export type DoraTier = 'Elite' | 'High' | 'Medium' | 'Low' | 'Insufficient Data';

export interface DoraSummary {
  tier: DoraTier;
  dfValue: number | null;
  ltValue: number | null;
  cfrValue: number | null;
  mttrValue: number | null;
}

/**
 * Classifies overall DORA delivery tier based on the 4 core DORA metrics.
 */
export function calculateDoraTier(kpis: KpiDefinition[], entries: KpiEntry[]): DoraSummary {
  const findVal = (key: 'df' | 'lt' | 'cfr' | 'mttr'): number | null => {
    const kpi = kpis.find((k) => k.doraKey === key);
    if (!kpi) return null;
    return getKpiStats(kpi, entries).latest;
  };

  const dfValue = findVal('df');
  const ltValue = findVal('lt');
  const cfrValue = findVal('cfr');
  const mttrValue = findVal('mttr');

  const scores: number[] = [];

  if (dfValue !== null) {
    // Deployments per week: >=7 Elite (4), >=1 High (3), >=0.25 Medium (2), else Low (1)
    scores.push(dfValue >= 7 ? 4 : dfValue >= 1 ? 3 : dfValue >= 0.25 ? 2 : 1);
  }
  if (ltValue !== null) {
    // Lead time in hours: <=24 Elite (4), <=168 High (3), <=720 Medium (2), else Low (1)
    scores.push(ltValue <= 24 ? 4 : ltValue <= 168 ? 3 : ltValue <= 720 ? 2 : 1);
  }
  if (cfrValue !== null) {
    // Change failure rate %: <=5 Elite (4), <=10 High (3), <=15 Medium (2), else Low (1)
    scores.push(cfrValue <= 5 ? 4 : cfrValue <= 10 ? 3 : cfrValue <= 15 ? 2 : 1);
  }
  if (mttrValue !== null) {
    // MTTR in minutes: <=60 Elite (4), <=1440 High (3), <=10080 Medium (2), else Low (1)
    scores.push(mttrValue <= 60 ? 4 : mttrValue <= 1440 ? 3 : mttrValue <= 10080 ? 2 : 1);
  }

  if (scores.length === 0) {
    return { tier: 'Insufficient Data', dfValue, ltValue, cfrValue, mttrValue };
  }

  const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
  const tier: DoraTier =
    avg >= 3.5 ? 'Elite' : avg >= 2.75 ? 'High' : avg >= 1.75 ? 'Medium' : 'Low';

  return { tier, dfValue, ltValue, cfrValue, mttrValue };
}

export interface HealthSummary {
  score: number; // 0-100
  green: number;
  amber: number;
  red: number;
  none: number;
  pillarScores: Record<KpiPillar, number>;
}

/**
 * Calculates overall portfolio KPI health score and per-pillar attainment.
 */
export function calculateOverallHealth(kpis: KpiDefinition[], entries: KpiEntry[]): HealthSummary {
  let green = 0;
  let amber = 0;
  let red = 0;
  let none = 0;

  const pillarBuckets: Record<KpiPillar, number[]> = {
    dora: [],
    sre: [],
    itil: [],
    project: [],
  };

  for (const kpi of kpis) {
    const stats = getKpiStats(kpi, entries);
    if (stats.rag === 'green') green++;
    else if (stats.rag === 'amber') amber++;
    else if (stats.rag === 'red') red++;
    else none++;

    if (stats.latest !== null) {
      pillarBuckets[kpi.pillar].push(Math.min(100, stats.attainmentPct));
    }
  }

  const allScores = Object.values(pillarBuckets).flat();
  const score =
    allScores.length > 0
      ? Math.round(allScores.reduce((a, b) => a + b, 0) / allScores.length)
      : 0;

  const avgBucket = (arr: number[]) =>
    arr.length > 0 ? Math.round(arr.reduce((a, b) => a + b, 0) / arr.length) : 0;

  return {
    score,
    green,
    amber,
    red,
    none,
    pillarScores: {
      dora: avgBucket(pillarBuckets.dora),
      sre: avgBucket(pillarBuckets.sre),
      itil: avgBucket(pillarBuckets.itil),
      project: avgBucket(pillarBuckets.project),
    },
  };
}

/**
 * Formats a numeric KPI value cleanly with its unit.
 */
export function formatKpiValue(value: number | null, unit: string): string {
  if (value === null || Number.isNaN(value)) return '—';
  const formatted = Number.isInteger(value)
    ? value.toString()
    : Math.abs(value) >= 100
      ? value.toFixed(1)
      : value.toFixed(2).replace(/\.?0+$/, '');
  if (unit === '%' || unit === '/wk') return `${formatted}${unit}`;
  if (unit === '$') return `$${formatted}`;
  return `${formatted} ${unit}`;
}

/**
 * Returns a YYYY-MM-DD date string in the user's local timezone.
 */
export function getLocalDateString(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
