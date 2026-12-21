const { app, BrowserWindow, ipcMain, shell } = require('electron');
const path = require('path');
const { getDbPath, loadData, saveData } = require('./db.cjs');

function createWindow() {
  const win = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 960,
    minHeight: 640,
    title: 'SysEng KPI Studio',
    backgroundColor: '#020617',
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      preload: path.join(__dirname, 'preload.cjs'),
    },
  });

  win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));

  win.webContents.setWindowOpenHandler(({ url }) => {
    try {
      const parsed = new URL(url);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        shell.openExternal(url);
      }
    } catch {
      // Ignore malformed external URLs
    }
    return { action: 'deny' };
  });
}

app.whenReady().then(() => {
  const userDataDir = app.getPath('userData');

  ipcMain.handle('db:load', async () => loadData(userDataDir));
  ipcMain.handle('db:save', async (_event, data) => saveData(userDataDir, data));
  ipcMain.handle('db:path', () => getDbPath(userDataDir));

  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
