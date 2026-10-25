const { contextBridge, ipcRenderer } = require('electron');

// Expose safe desktop bridge to the web app
contextBridge.exposeInMainWorld('dhikrlyDesktop', {
  isDesktop: true,
  platform: process.platform,
  version: '2.4.1',
  openExternal: (url) => ipcRenderer.send('open-external', url),
});
