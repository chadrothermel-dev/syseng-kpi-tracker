import { describe, expect, it } from 'vitest';
import { createSeedData } from '../data/seedData';
import {
  exportEntriesToCsv,
  exportProjectsToCsv,
  exportSummaryToCsv,
  generateMarkdownReport,
  parseCsvImport,
} from './exporters';

describe('exporters', () => {
  it('exports summary, entries, and projects CSVs with headers', () => {
    const data = createSeedData();
    const summaryCsv = exportSummaryToCsv(data.kpis, data.entries);
    expect(summaryCsv.split('\n')[0]).toContain('KPI Name,Pillar,Latest Value');

    const entriesCsv = exportEntriesToCsv(data.kpis, data.entries, data.projects);
    expect(entriesCsv.split('\n').length).toBe(data.entries.length + 1);

    const projectsCsv = exportProjectsToCsv(data.projects, data.tasks);
    expect(projectsCsv.split('\n').length).toBe(data.projects.length + 1);
  });

  it('generates a Markdown executive report', () => {
    const data = createSeedData();
    const md = generateMarkdownReport(data, {
      title: 'Weekly SysEng Report',
      executiveSummary: 'All systems nominal.',
      pillars: ['dora', 'sre'],
    });
    expect(md).toContain('# Weekly SysEng Report');
    expect(md).toContain('DORA Delivery Tier:** Elite');
    expect(md).toContain('Deployment Frequency');
  });

  it('parses valid CSV rows and skips malformed rows', () => {
    const data = createSeedData();
    const csv = [
      'Date,KPI Name,Value,Note',
      '2026-12-19,Deployment Frequency,10,Automated release',
      'bad-date,Deployment Frequency,10,Should skip',
    ].join('\n');

    const res = parseCsvImport(csv, data.kpis);
    expect(res.entries.length).toBe(1);
    expect(res.entries[0].kpiId).toBe('kpi-df');
    expect(res.entries[0].value).toBe(10);
    expect(res.skipped).toBe(1);
  });
});
