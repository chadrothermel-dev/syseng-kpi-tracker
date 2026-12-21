const fs = require('fs');
const path = require('path');
const initSqlJs = require('sql.js');

let dbInstance = null;
let dbFilePath = null;
let dbQueue = Promise.resolve();

function enqueueDbOp(op) {
  const run = dbQueue.then(op, op);
  dbQueue = run.catch(() => {});
  return run;
}

async function getDb(userDataDir) {
  if (dbInstance) return dbInstance;

  dbFilePath = path.join(userDataDir, 'syseng-kpi.db');
  const wasmPath = require.resolve('sql.js/dist/sql-wasm.wasm');
  const wasmBinary = fs.readFileSync(wasmPath);
  const SQL = await initSqlJs({ wasmBinary });

  if (fs.existsSync(dbFilePath)) {
    try {
      const fileBuffer = fs.readFileSync(dbFilePath);
      dbInstance = new SQL.Database(fileBuffer);
    } catch (err) {
      console.error('Failed to open existing SQLite DB, backing up and reinitializing:', err);
      const backupPath = `${dbFilePath}.corrupt.${Date.now()}`;
      try {
        fs.renameSync(dbFilePath, backupPath);
      } catch (backupErr) {
        console.error('Failed to back up corrupted DB file:', backupErr);
      }
      dbInstance = new SQL.Database();
    }
  } else {
    dbInstance = new SQL.Database();
  }

  dbInstance.run(`
    CREATE TABLE IF NOT EXISTS app_meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS kpis (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      pillar TEXT NOT NULL,
      description TEXT NOT NULL,
      unit TEXT NOT NULL,
      direction TEXT NOT NULL,
      target REAL NOT NULL,
      warning_threshold REAL NOT NULL,
      project_id TEXT,
      dora_key TEXT
    );
    CREATE TABLE IF NOT EXISTS kpi_entries (
      id TEXT PRIMARY KEY,
      kpi_id TEXT NOT NULL,
      value REAL NOT NULL,
      date TEXT NOT NULL,
      note TEXT,
      project_id TEXT,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      status TEXT NOT NULL,
      owner TEXT NOT NULL,
      target_date TEXT NOT NULL,
      progress INTEGER NOT NULL,
      budget_hours REAL NOT NULL,
      actual_hours REAL NOT NULL,
      description TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL,
      title TEXT NOT NULL,
      status TEXT NOT NULL,
      priority TEXT NOT NULL,
      due_date TEXT NOT NULL,
      hours_saved_estimate REAL NOT NULL,
      completed_at TEXT
    );
  `);

  return dbInstance;
}

function persistDb() {
  if (!dbInstance || !dbFilePath) return;
  const dir = path.dirname(dbFilePath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  const data = dbInstance.export();
  const tmpPath = `${dbFilePath}.tmp`;
  fs.writeFileSync(tmpPath, Buffer.from(data));
  fs.renameSync(tmpPath, dbFilePath);
}

function queryAll(db, sql) {
  const stmt = db.prepare(sql);
  const rows = [];
  while (stmt.step()) {
    rows.push(stmt.getAsObject());
  }
  stmt.free();
  return rows;
}

async function loadData(userDataDir) {
  return enqueueDbOp(async () => {
    const db = await getDb(userDataDir);
  const metaRows = queryAll(db, 'SELECT key, value FROM app_meta');
  const meta = Object.fromEntries(metaRows.map((r) => [r.key, r.value]));

  if (!meta.initialized) {
    return null;
  }

  const kpis = queryAll(db, 'SELECT * FROM kpis').map((r) => ({
    id: r.id,
    name: r.name,
    pillar: r.pillar,
    description: r.description,
    unit: r.unit,
    direction: r.direction,
    target: Number(r.target),
    warningThreshold: Number(r.warning_threshold),
    projectId: r.project_id || undefined,
    doraKey: r.dora_key || undefined,
  }));

  const entries = queryAll(db, 'SELECT * FROM kpi_entries').map((r) => ({
    id: r.id,
    kpiId: r.kpi_id,
    value: Number(r.value),
    date: r.date,
    note: r.note || undefined,
    projectId: r.project_id || undefined,
    createdAt: r.created_at,
  }));

  const projects = queryAll(db, 'SELECT * FROM projects').map((r) => ({
    id: r.id,
    name: r.name,
    category: r.category,
    status: r.status,
    owner: r.owner,
    targetDate: r.target_date,
    progress: Number(r.progress),
    budgetHours: Number(r.budget_hours),
    actualHours: Number(r.actual_hours),
    description: r.description,
  }));

  const tasks = queryAll(db, 'SELECT * FROM tasks').map((r) => ({
    id: r.id,
    projectId: r.project_id,
    title: r.title,
    status: r.status,
    priority: r.priority,
    dueDate: r.due_date,
    hoursSavedEstimate: Number(r.hours_saved_estimate),
    completedAt: r.completed_at || undefined,
  }));

    return {
      version: Number(meta.version || 1),
      kpis,
      entries,
      projects,
      tasks,
      lastUpdated: meta.last_updated || new Date().toISOString(),
    };
  });
}

async function saveData(userDataDir, data) {
  return enqueueDbOp(async () => {
    const db = await getDb(userDataDir);
  db.run('BEGIN TRANSACTION');
  try {
    db.run('DELETE FROM kpis');
    db.run('DELETE FROM kpi_entries');
    db.run('DELETE FROM projects');
    db.run('DELETE FROM tasks');
    db.run('DELETE FROM app_meta');

    const kpiStmt = db.prepare(
      'INSERT INTO kpis (id, name, pillar, description, unit, direction, target, warning_threshold, project_id, dora_key) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );
    for (const k of data.kpis || []) {
      kpiStmt.run([
        k.id,
        k.name,
        k.pillar,
        k.description,
        k.unit,
        k.direction,
        k.target,
        k.warningThreshold,
        k.projectId ?? null,
        k.doraKey ?? null,
      ]);
    }
    kpiStmt.free();

    const entryStmt = db.prepare(
      'INSERT INTO kpi_entries (id, kpi_id, value, date, note, project_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    );
    for (const e of data.entries || []) {
      entryStmt.run([
        e.id,
        e.kpiId,
        e.value,
        e.date,
        e.note ?? null,
        e.projectId ?? null,
        e.createdAt,
      ]);
    }
    entryStmt.free();

    const projStmt = db.prepare(
      'INSERT INTO projects (id, name, category, status, owner, target_date, progress, budget_hours, actual_hours, description) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );
    for (const p of data.projects || []) {
      projStmt.run([
        p.id,
        p.name,
        p.category,
        p.status,
        p.owner,
        p.targetDate,
        p.progress,
        p.budgetHours,
        p.actualHours,
        p.description,
      ]);
    }
    projStmt.free();

    const taskStmt = db.prepare(
      'INSERT INTO tasks (id, project_id, title, status, priority, due_date, hours_saved_estimate, completed_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    );
    for (const t of data.tasks || []) {
      taskStmt.run([
        t.id,
        t.projectId,
        t.title,
        t.status,
        t.priority,
        t.dueDate,
        t.hoursSavedEstimate,
        t.completedAt ?? null,
      ]);
    }
    taskStmt.free();

    const metaStmt = db.prepare('INSERT INTO app_meta (key, value) VALUES (?, ?)');
    metaStmt.run(['initialized', '1']);
    metaStmt.run(['version', String(data.version || 1)]);
    metaStmt.run(['last_updated', data.lastUpdated || new Date().toISOString()]);
    metaStmt.free();

      db.run('COMMIT');
      persistDb();
    } catch (err) {
      db.run('ROLLBACK');
      throw err;
    }
  });
}

function getDbPath(userDataDir) {
  return path.join(userDataDir, 'syseng-kpi.db');
}

module.exports = { loadData, saveData, getDbPath };
