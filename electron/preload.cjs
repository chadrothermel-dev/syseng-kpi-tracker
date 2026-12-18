const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('sysengDb', {
  loadData: () => ipcRenderer.invoke('db:load'),
  saveData: (data) => ipcRenderer.invoke('db:save', data),
  getDbPath: () => ipcRenderer.invoke('db:path'),
});
