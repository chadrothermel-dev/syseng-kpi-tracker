import { useRef, useState } from 'react';
import { Download, RefreshCw, Trash2, Upload } from 'lucide-react';
import type { AppData, KpiEntry } from '../types/kpi';
import { downloadFile, parseCsvImport } from '../utils/exporters';

interface DataViewProps {
  data: AppData;
  dbPath?: string | null;
  onImportJson: (next: AppData) => void;
  onImportCsvEntries: (entries: KpiEntry[]) => void;
  onResetDemo: () => void;
  onClearAll: () => void;
}

export function DataView({
  data,
  dbPath,
  onImportJson,
  onImportCsvEntries,
  onResetDemo,
  onClearAll,
}: DataViewProps) {
  const [message, setMessage] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<'demo' | 'clear' | null>(null);
  const jsonInputRef = useRef<HTMLInputElement>(null);
  const csvInputRef = useRef<HTMLInputElement>(null);

  const handleJsonExport = () => {
    const stamp = new Date().toISOString().slice(0, 10);
    downloadFile(
      JSON.stringify(data, null, 2),
      `syseng-kpi-backup-${stamp}.json`,
      'application/json'
    );
  };

  const handleJsonUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Partial<AppData>;
        if (!Array.isArray(parsed.kpis) || !Array.isArray(parsed.entries)) {
          setMessage('Invalid JSON backup file structure.');
          return;
        }
        const normalized: AppData = {
          version: typeof parsed.version === 'number' ? parsed.version : 1,
          kpis: parsed.kpis,
          entries: parsed.entries,
          projects: Array.isArray(parsed.projects) ? parsed.projects : [],
          tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
          lastUpdated: typeof parsed.lastUpdated === 'string' ? parsed.lastUpdated : new Date().toISOString(),
        };
        onImportJson(normalized);
        setMessage(`Restored backup (${normalized.entries.length} entries, ${normalized.projects.length} projects).`);
      } catch {
        setMessage('Failed to parse JSON file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleCsvUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const { entries, skipped } = parseCsvImport(String(reader.result), data.kpis);
      if (entries.length > 0) {
        onImportCsvEntries(entries);
      }
      setMessage(
        `CSV import complete: ${entries.length} entries added, ${skipped} row(s) skipped.`
      );
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white">Import, Backup & Data</h1>
        <p className="text-sm text-slate-400">
          {dbPath
            ? `Stored in local SQLite database: ${dbPath}`
            : 'Your data is stored locally in your browser. Export JSON backups anytime to sync between GitHub Pages and the Windows desktop app.'}
        </p>
      </div>

      {message && (
        <div className="rounded-lg border border-indigo-500/30 bg-indigo-500/10 px-4 py-3 text-sm text-indigo-200">
          {message}
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
          <h2 className="text-base font-semibold text-white">Full JSON Backup & Restore</h2>
          <p className="mt-1 text-xs text-slate-400">
            Includes all custom KPIs, historical entries, projects, and tasks.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              onClick={handleJsonExport}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
            >
              <Download className="h-4 w-4" />
              Download JSON Backup
            </button>
            <button
              onClick={() => jsonInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-950 px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800"
            >
              <Upload className="h-4 w-4" />
              Restore from JSON
            </button>
            <input
              ref={jsonInputRef}
              type="file"
              accept=".json"
              onChange={handleJsonUpload}
              className="hidden"
            />
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
          <h2 className="text-base font-semibold text-white">Bulk CSV Import</h2>
          <p className="mt-1 text-xs text-slate-400">
            Upload a CSV with columns: <code className="text-slate-300">Date (YYYY-MM-DD), KPI Name, Value, Note</code>.
          </p>
          <div className="mt-4">
            <button
              onClick={() => csvInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-950 px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800"
            >
              <Upload className="h-4 w-4 text-emerald-400" />
              Import CSV Entries
            </button>
            <input
              ref={csvInputRef}
              type="file"
              accept=".csv"
              onChange={handleCsvUpload}
              className="hidden"
            />
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5 md:col-span-2">
          <h2 className="text-base font-semibold text-white">Workspace Reset Options</h2>
          <p className="mt-1 text-xs text-slate-400">
            Load the 8-week Systems Engineering sample dataset to explore charts, or clear entries and projects to start tracking your own environment from scratch.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            {confirmAction === 'demo' ? (
              <div className="flex flex-wrap items-center gap-2 rounded-lg border border-indigo-500/40 bg-indigo-500/10 px-3 py-2 text-xs">
                <span className="text-indigo-200">Replace current workspace with sample demo data?</span>
                <button
                  type="button"
                  onClick={() => {
                    onResetDemo();
                    setConfirmAction(null);
                    setMessage('Loaded sample 8-week Systems Engineering KPI dataset.');
                  }}
                  className="rounded bg-indigo-600 px-2.5 py-1 font-semibold text-white hover:bg-indigo-500"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmAction(null)}
                  className="rounded border border-slate-700 px-2.5 py-1 text-slate-300 hover:bg-slate-800"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmAction('demo')}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-950 px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800"
              >
                <RefreshCw className="h-4 w-4 text-indigo-400" />
                Load Sample Demo Data
              </button>
            )}

            {confirmAction === 'clear' ? (
              <div className="flex flex-wrap items-center gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs">
                <span className="text-rose-200">Delete all entries, projects, and tasks?</span>
                <button
                  type="button"
                  onClick={() => {
                    onClearAll();
                    setConfirmAction(null);
                    setMessage('Cleared all entries and projects. Ready for fresh tracking.');
                  }}
                  className="rounded bg-rose-600 px-2.5 py-1 font-semibold text-white hover:bg-rose-500"
                >
                  Confirm Clear
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmAction(null)}
                  className="rounded border border-slate-700 px-2.5 py-1 text-slate-300 hover:bg-slate-800"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmAction('clear')}
                className="inline-flex items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
              >
                <Trash2 className="h-4 w-4" />
                Clear Entries & Projects (Start Fresh)
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
