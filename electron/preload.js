const { contextBridge, ipcRenderer } = require('electron');

// Expose safe desktop bridge to the web app
contextBridge.exposeInMainWorld('dhikrlyDesktop', {
  isDesktop: true,
  platform: process.platform,
  version: '2.4.5',
  openExternal: (url) => ipcRenderer.send('open-external', url),
  sendNotification: (payload) => ipcRenderer.invoke('show-notification', payload),
  getLoginItemSettings: () => ipcRenderer.invoke('get-login-item-settings'),
  setLoginItemSettings: (settings) => ipcRenderer.invoke('set-login-item-settings', settings),
  showMainWindow: (url) => ipcRenderer.invoke('show-main-window', url),
  checkForUpdates: () => ipcRenderer.invoke('check-for-updates'),
  quitAndInstallUpdate: () => ipcRenderer.invoke('quit-and-install-update'),
  getUpdateStatus: () => ipcRenderer.invoke('get-update-status'),
  onAutoUpdaterStatus: (callback) => {
    if (typeof callback !== 'function') return () => {};
    const handler = (event, data) => callback(data);
    ipcRenderer.on('auto-updater-status', handler);
    return () => ipcRenderer.removeListener('auto-updater-status', handler);
  },
});
