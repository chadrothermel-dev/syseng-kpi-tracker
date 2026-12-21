import { describe, expect, it } from 'vitest';
import { createSeedData } from '../data/seedData';
import {
  calculateDoraTier,
  calculateOverallHealth,
  computeMedian,
  evaluateRagStatus,
  formatKpiValue,
  getKpiStats,
  getLocalDateString,
} from './kpiMath';
import type { KpiDefinition, KpiEntry } from '../types/kpi';

describe('kpiMath', () => {
  it('evaluates RAG status for higher-better and lower-better KPIs', () => {
    const data = createSeedData();
    const uptime = data.kpis.find((k) => k.id === 'kpi-uptime')!;
    const mttr = data.kpis.find((k) => k.id === 'kpi-mttr')!;

    expect(evaluateRagStatus(uptime, 99.98)).toBe('green');
    expect(evaluateRagStatus(uptime, 99.85)).toBe('amber');
    expect(evaluateRagStatus(uptime, 99.5)).toBe('red');
    expect(evaluateRagStatus(uptime, null)).toBe('none');

    expect(evaluateRagStatus(mttr, 35)).toBe('green');
    expect(evaluateRagStatus(mttr, 90)).toBe('amber');
    expect(evaluateRagStatus(mttr, 180)).toBe('red');
  });

  it('computes median accurately for odd and even counts', () => {
    expect(computeMedian([])).toBeNull();
    expect(computeMedian([10, 30, 20])).toBe(20);
    expect(computeMedian([10, 20, 30, 40])).toBe(25);
  });

  it('calculates DORA Elite tier on seed dataset', () => {
    const data = createSeedData();
    const dora = calculateDoraTier(data.kpis, data.entries);
    expect(dora.tier).toBe('Elite');
    expect(dora.dfValue).toBe(9);
    expect(dora.ltValue).toBe(19);
    expect(dora.cfrValue).toBe(4.2);
    expect(dora.mttrValue).toBe(36);
  });

  it('computes overall health and KPI stats', () => {
    const data = createSeedData();
    const health = calculateOverallHealth(data.kpis, data.entries);
    expect(health.score).toBeGreaterThanOrEqual(90);
    expect(health.green).toBe(12);

    const dfKpi = data.kpis.find((k) => k.id === 'kpi-df')!;
    const stats = getKpiStats(dfKpi, data.entries);
    expect(stats.latest).toBe(9);
    expect(stats.previous).toBe(8);
    expect(stats.delta).toBe(1);
    expect(stats.count).toBe(8);
  });

  it('formats KPI values with units cleanly', () => {
    expect(formatKpiValue(99.95, '%')).toBe('99.95%');
    expect(formatKpiValue(36, 'min')).toBe('36 min');
    expect(formatKpiValue(null, '%')).toBe('—');
  });

  it('handles zero and negative targets in attainmentPct and local date formatting', () => {
    const zeroTargetLower: KpiDefinition = {
      id: 'kpi-sev1',
      name: 'Sev-1 Incidents',
      pillar: 'sre',
      description: 'Monthly Sev-1 incidents',
      unit: 'count',
      direction: 'lower-better',
      target: 0,
      warningThreshold: 2,
    };
    const mkEntry = (value: number): KpiEntry => ({
      id: `e-${value}`,
      kpiId: 'kpi-sev1',
      value,
      date: '2026-12-20',
      createdAt: '2026-12-20T00:00:00Z',
    });

    expect(getKpiStats(zeroTargetLower, [mkEntry(0)]).attainmentPct).toBe(100);
    expect(getKpiStats(zeroTargetLower, [mkEntry(1)]).attainmentPct).toBe(75);
    expect(getKpiStats(zeroTargetLower, [mkEntry(4)]).attainmentPct).toBe(0);

    const zeroTargetHigher: KpiDefinition = {
      ...zeroTargetLower,
      id: 'kpi-net',
      direction: 'higher-better',
      target: 0,
      warningThreshold: -5,
    };
    expect(getKpiStats({ ...zeroTargetHigher }, [{ ...mkEntry(-2), kpiId: 'kpi-net' }]).attainmentPct).toBe(0);
    expect(getKpiStats({ ...zeroTargetHigher }, [{ ...mkEntry(0), kpiId: 'kpi-net' }]).attainmentPct).toBe(100);

    expect(getLocalDateString(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
});
