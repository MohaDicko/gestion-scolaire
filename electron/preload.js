const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  isDesktop: true,
  printPage: () => ipcRenderer.invoke('desktop:print'),
  getDatabasePath: () => ipcRenderer.invoke('desktop:db-path'),
});
