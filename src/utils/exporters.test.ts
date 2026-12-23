import { describe, expect, it } from 'vitest';
import { createSeedData } from '../data/seedData';
import {
  exportEntriesToCsv,
  exportProjectsToCsv,
  exportSummaryToCsv,
  generateDashboardHtmlSnapshot,
  generateMarkdownReport,
  generateShareableStatusText,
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

  it('supports RFC-4180 quoted commas, escaped quotes, multiline notes, and skips empty values or invalid dates', () => {
    const data = createSeedData();
    const csv = [
      '"Date","KPI Name","Value","Note"',
      '2026-12-20,"Deployment Frequency",12,"Release 1, ""hotfix""\nsecond line"',
      '2026-12-20,Deployment Frequency,"",Empty value should skip',
      '2026-02-31,Deployment Frequency,5,Invalid calendar date should skip',
      '2026-04-31,Deployment Frequency,5,April 31 should skip',
    ].join('\r\n');

    const res = parseCsvImport(csv, data.kpis);
    expect(res.entries.length).toBe(1);
    expect(res.entries[0].value).toBe(12);
    expect(res.entries[0].note).toBe('Release 1, "hotfix"\nsecond line');
    expect(res.skipped).toBe(3);

    const res2 = parseCsvImport('Date,KPI Name,Value\n2026-12-20,Deployment Frequency,12', data.kpis);
    expect(res2.entries[0].id).not.toBe(res.entries[0].id);
  });

  it('neutralizes CSV formula injection in string cells while preserving negative numbers', () => {
    const data = createSeedData();
    const entries = [
      {
        id: 'e-formula',
        kpiId: 'kpi-df',
        value: -3,
        date: '2026-12-20',
        note: '=CMD("calc")',
        createdAt: '2026-12-20T00:00:00Z',
      },
    ];
    const csv = exportEntriesToCsv(data.kpis, entries, data.projects);
    expect(csv).toContain(',-3,');
    expect(csv).toContain(`"'=CMD(""calc"")"`);
  });

  it('escapes pipe characters in Markdown report tables', () => {
    const data = createSeedData();
    data.kpis[0] = { ...data.kpis[0], name: 'Deploy | Prod' };
    data.projects[0] = { ...data.projects[0], name: 'Core | Infra', category: 'Net | Sec' };

    const md = generateMarkdownReport(data, {
      title: 'Pipe Escape Test',
      executiveSummary: '',
      pillars: ['dora'],
    });
    expect(md).toContain('| Deploy \\| Prod |');
    expect(md).toContain('| Core \\| Infra | Net \\| Sec |');
  });

  it('generates shareable status text and escaped HTML dashboard snapshot', () => {
    const data = createSeedData();
    data.projects[0] = { ...data.projects[0], name: 'Azure <Hub>' };

    const text = generateShareableStatusText(data, { pillar: 'dora' });
    expect(text).toContain('SysEng KPI Studio — Status Snapshot');
    expect(text).toContain('Deployment Frequency');
    expect(text).toContain('Azure <Hub>');

    const html = generateDashboardHtmlSnapshot(data, { pillar: 'dora' });
    expect(html).toContain('<!doctype html>');
    expect(html).toContain('Azure &lt;Hub&gt;');
    expect(html).not.toContain('Azure <Hub>');
  });
});
