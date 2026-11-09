const { app, BrowserWindow, shell, Menu, ipcMain, session, Notification, Tray, nativeImage } = require('electron');
const { autoUpdater } = require('electron-updater');
const path = require('path');
const http = require('http');
const net = require('net');

// Set application name and system model ID early for notification registration
app.name = 'Dhikrly';
if (app.setName) {
  app.setName('Dhikrly');
}
app.setAppUserModelId('com.dhikrly.app');

// ── Register custom protocol scheme 'dhikrly://' ──
if (process.defaultApp) {
  if (process.argv.length >= 2) {
    app.setAsDefaultProtocolClient('dhikrly', process.execPath, [path.resolve(process.argv[1])]);
  }
} else {
  app.setAsDefaultProtocolClient('dhikrly');
}

// ── Protect process.title from being overwritten by Next.js start-server ──
// Next.js sets `process.title = "next-server (v16.1.7)"` which corrupts the macOS menu bar title.
let appTitle = 'Dhikrly';
try {
  Object.defineProperty(process, 'title', {
    get: () => appTitle,
    set: (val) => {
      // Ignore renaming to next-server
      if (val && !val.includes('next-server')) {
        appTitle = val;
      }
    },
    configurable: true,
    enumerable: true,
  });
} catch {
  process.title = 'Dhikrly';
}

// ── macOS GPU Hardware Acceleration & Metal Optimization Flags ──
app.commandLine.appendSwitch('enable-gpu-rasterization');
app.commandLine.appendSwitch('enable-zero-copy');
app.commandLine.appendSwitch('ignore-gpu-blocklist');
app.commandLine.appendSwitch('enable-smooth-scrolling');
app.commandLine.appendSwitch('enable-accelerated-video-decode');
app.commandLine.appendSwitch('enable-features', 'VaapiVideoDecoder,CanvasOopRasterization,Metal');
app.commandLine.appendSwitch('disable-background-timer-throttling');

let mainWindow = null;
let serverPort = null;
let isQuitting = false;
let tray = null;
let pendingDeepLinkUrl = null;
const DEDICATED_PORT = 39482;

const CHROME_USER_AGENT =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/133.0.0.0 Safari/537.36';

/**
 * Show and focus the main window, bringing it to the front on macOS
 */
function showMainWindow(url) {
  if (!mainWindow || mainWindow.isDestroyed()) {
    if (serverPort) createWindow(serverPort);
    return;
  }
  if (mainWindow.isMinimized()) mainWindow.restore();
  if (process.platform === 'darwin') {
    app.focus({ steal: true });
  }
  mainWindow.show();
  mainWindow.focus();
  if (url && serverPort) {
    const targetUrl = url.startsWith('http') ? url : `http://127.0.0.1:${serverPort}${url}`;
    mainWindow.loadURL(targetUrl);
  }
  updateTrayMenu();
}

/**
 * Handle custom scheme deep links (dhikrly://auth/callback?code=...)
 */
function handleDeepLink(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return;
  try {
    const normalized = rawUrl.replace(/^dhikrly:\/\//i, 'http://localhost/');
    const parsed = new URL(normalized);

    let targetPath = parsed.pathname || '';
    if (!targetPath.startsWith('/')) targetPath = '/' + targetPath;

    const fullTarget = `${targetPath}${parsed.search || ''}${parsed.hash || ''}`;
    showMainWindow(fullTarget);
  } catch (err) {
    console.warn('Failed to parse deep link URL:', rawUrl, err);
    showMainWindow();
  }
}

// macOS deep link event listener
app.on('open-url', (event, url) => {
  event.preventDefault();
  if (app.isReady() && mainWindow && serverPort) {
    handleDeepLink(url);
  } else {
    pendingDeepLinkUrl = url;
  }
});

// In-process handoff bridge for local Next.js server requests
global.__dhikrlyHandoff = (searchAndHash) => {
  if (serverPort) {
    showMainWindow(`/auth/callback${searchAndHash || ''}`);
  }
};

/**
 * Toggle main window visibility from Tray icon
 */
function toggleMainWindow() {
  if (!mainWindow || mainWindow.isDestroyed()) {
    if (serverPort) createWindow(serverPort);
    return;
  }
  if (mainWindow.isVisible()) {
    mainWindow.hide();
  } else {
    mainWindow.show();
    mainWindow.focus();
  }
  updateTrayMenu();
}

const appIconPngPath = path.join(__dirname, 'assets', 'icon.png');
let appIconNativeImage = null;
try {
  appIconNativeImage = nativeImage.createFromPath(appIconPngPath);
} catch (e) {
  console.warn('Could not load app icon image:', e);
}

// ── Auto Updater Configuration ──
autoUpdater.autoDownload = true;
autoUpdater.autoInstallOnAppQuit = true;
let updateStatus = { status: 'idle', info: null, progress: null };

function setupAutoUpdater() {
  if (!app.isPackaged) return;

  autoUpdater.on('checking-for-update', () => {
    updateStatus = { status: 'checking', info: null, progress: null };
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('auto-updater-status', updateStatus);
    }
  });

  autoUpdater.on('update-available', (info) => {
    updateStatus = { status: 'available', info, progress: null };
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('auto-updater-status', updateStatus);
    }
    showNativeNotification({
      title: 'Dhikrly Update Available ✨',
      body: `Version ${info.version} is downloading automatically in the background.`,
    });
    updateTrayMenu();
  });

  autoUpdater.on('update-not-available', (info) => {
    updateStatus = { status: 'not-available', info, progress: null };
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('auto-updater-status', updateStatus);
    }
  });

  autoUpdater.on('download-progress', (progressObj) => {
    updateStatus = { status: 'downloading', info: null, progress: progressObj };
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('auto-updater-status', updateStatus);
    }
  });

  autoUpdater.on('update-downloaded', (info) => {
    updateStatus = { status: 'downloaded', info, progress: null };
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('auto-updater-status', updateStatus);
    }
    showNativeNotification({
      title: 'Dhikrly Update Ready 🚀',
      body: `Version ${info.version} is downloaded. Restart Dhikrly to apply now.`,
    });
    updateTrayMenu();
  });

  autoUpdater.on('error', (err) => {
    console.warn('[AutoUpdater] Error:', err?.message || err);
    updateStatus = { status: 'error', error: err?.message || 'Check failed' };
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('auto-updater-status', updateStatus);
    }
  });

  // Check silently on startup
  setTimeout(() => {
    try {
      autoUpdater.checkForUpdates().catch(() => {});
    } catch {}
  }, 10000);
}

/**
 * Display a native macOS notification via Notification Center with authentic app icon
 */
function showNativeNotification({ title, body, icon, url, silent }) {
  if (!Notification.isSupported()) {
    return false;
  }

  let notifIcon = icon;
  if (!notifIcon && appIconNativeImage && !appIconNativeImage.isEmpty()) {
    notifIcon = appIconNativeImage;
  }

  const notif = new Notification({
    title: title || 'Dhikrly',
    body: body || '',
    icon: notifIcon,
    silent: Boolean(silent),
  });

  notif.on('click', () => {
    showMainWindow(url);
  });

  notif.show();
  return true;
}

/**
 * Initialize the macOS Menu Bar Status Item (Tray)
 */
function createTray() {
  if (tray) return;

  const iconPath = path.join(__dirname, 'assets', 'tray-icon.png');
  const trayIcon = nativeImage.createFromPath(iconPath);
  trayIcon.setTemplateImage(true);

  tray = new Tray(trayIcon);
  tray.setToolTip('Dhikrly — Daily Spiritual Sanctuary');

  updateTrayMenu();

  tray.on('click', () => {
    toggleMainWindow();
  });
}

/**
 * Rebuild the Tray context menu with dynamic state (open/hide, login item, auto-update)
 */
function updateTrayMenu() {
  if (!tray) return;

  const isWindowVisible = mainWindow && !mainWindow.isDestroyed() && mainWindow.isVisible();
  let openAtLogin = false;
  try {
    openAtLogin = app.getLoginItemSettings().openAtLogin;
  } catch {
    // ignore
  }

  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Dhikrly — Daily Sanctuary',
      enabled: false,
    },
    { type: 'separator' },
    {
      label: isWindowVisible ? 'Hide Window' : 'Open Dhikrly',
      click: () => toggleMainWindow(),
    },
    {
      label: 'Prayer & Adhan Times…',
      click: () => showMainWindow('/salah'),
    },
    {
      label: 'Notification Settings…',
      click: () => showMainWindow('/settings'),
    },
    { type: 'separator' },
    {
      label: 'Start at Login',
      type: 'checkbox',
      checked: openAtLogin,
      click: (menuItem) => {
        try {
          app.setLoginItemSettings({
            openAtLogin: menuItem.checked,
            openAsHidden: true,
          });
        } catch (e) {
          console.warn('Could not update login item settings:', e);
        }
        updateTrayMenu();
      },
    },
    {
      label: updateStatus.status === 'downloaded' ? '🚀 Restart to Update Dhikrly' : 'Check for Updates…',
      click: () => {
        if (updateStatus.status === 'downloaded') {
          autoUpdater.quitAndInstall();
        } else if (app.isPackaged) {
          autoUpdater.checkForUpdates().catch(() => {});
        } else {
          showNativeNotification({
            title: 'Development Mode',
            body: 'Auto-updates are active on packaged release builds.',
          });
        }
      },
    },
    {
      label: 'Test macOS Notification',
      click: () => {
        showNativeNotification({
          title: 'Dhikrly — Alerts Active 🕌',
          body: 'Background prayer times & dhikr notifications are running smoothly on your Mac.',
        });
      },
    },
    { type: 'separator' },
    {
      label: 'Quit Dhikrly',
      accelerator: 'CmdOrCtrl+Q',
      click: () => {
        isQuitting = true;
        app.quit();
      },
    },
  ]);

  tray.setContextMenu(contextMenu);
}

// Ensure single app instance
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', (event, commandLine) => {
    showMainWindow();
    const deepLink = commandLine?.find(
      (arg) => typeof arg === 'string' && arg.startsWith('dhikrly://')
    );
    if (deepLink) {
      handleDeepLink(deepLink);
    }
  });
}

/**
 * Check if the dedicated port is available
 */
function isPortAvailable(port) {
  return new Promise((resolve) => {
    const srv = net.createServer();
    srv.once('error', () => resolve(false));
    srv.once('listening', () => {
      srv.close(() => resolve(true));
    });
    srv.listen(port, '127.0.0.1');
  });
}

/**
 * Get optimal port (39482)
 */
async function getOptimalPort() {
  const isDedicatedAvailable = await isPortAvailable(DEDICATED_PORT);
  if (isDedicatedAvailable) {
    return DEDICATED_PORT;
  }

  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.listen(0, '127.0.0.1', () => {
      const port = srv.address().port;
      srv.close(() => resolve(port));
    });
    srv.on('error', reject);
  });
}

/**
 * Poll localhost until the Next.js server is ready
 */
function waitForServer(port, timeout = 30000) {
  const startTime = Date.now();
  return new Promise((resolve, reject) => {
    function ping() {
      const req = http.get(`http://127.0.0.1:${port}`, (res) => {
        res.resume();
        resolve();
      });

      req.on('error', () => {
        if (Date.now() - startTime > timeout) {
          reject(new Error('Next.js server failed to start within timeout'));
        } else {
          setTimeout(ping, 50);
        }
      });

      req.setTimeout(600, () => {
        req.destroy();
        setTimeout(ping, 50);
      });
    }

    ping();
  });
}

/**
 * Start the Next.js standalone server in-process
 */
async function startNextServerInProcess() {
  serverPort = await getOptimalPort();

  const isPackaged = app.isPackaged;
  const standaloneDir = isPackaged
    ? path.join(process.resourcesPath, 'standalone')
    : path.join(__dirname, '..', '.next', 'standalone');

  const serverScript = path.join(standaloneDir, 'server.js');

  process.env.NODE_ENV = 'production';
  process.env.PORT = String(serverPort);
  process.env.HOSTNAME = '127.0.0.1';
  process.chdir(standaloneDir);

  require(serverScript);

  // Re-affirm title after requiring Next.js
  process.title = 'Dhikrly';
  app.name = 'Dhikrly';
  if (app.setName) app.setName('Dhikrly');

  await waitForServer(serverPort);
  return serverPort;
}

/**
 * Build native macOS application menu
 */
function createMenu() {
  const isMac = process.platform === 'darwin';

  const template = [
    ...(isMac
      ? [
          {
            label: 'Dhikrly',
            submenu: [
              { role: 'about', label: 'About Dhikrly' },
              { type: 'separator' },
              {
                label: 'Settings…',
                accelerator: 'CmdOrCtrl+,',
                click: () => {
                  if (mainWindow && serverPort) {
                    mainWindow.loadURL(`http://127.0.0.1:${serverPort}/settings`);
                  }
                },
              },
              { type: 'separator' },
              { role: 'services' },
              { type: 'separator' },
              { role: 'hide', label: 'Hide Dhikrly' },
              { role: 'hideOthers' },
              { role: 'unhide' },
              { type: 'separator' },
              { role: 'quit', label: 'Quit Dhikrly' },
            ],
          },
        ]
      : []),
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { role: 'selectAll' },
      ],
    },
    {
      label: 'View',
      submenu: [
        { role: 'reload' },
        { role: 'forceReload' },
        { role: 'toggleDevTools' },
        { type: 'separator' },
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' },
      ],
    },
    {
      label: 'Navigate',
      submenu: [
        {
          label: 'Back',
          accelerator: 'CmdOrCtrl+[',
          click: () => {
            if (mainWindow && mainWindow.webContents.canGoBack()) {
              mainWindow.webContents.goBack();
            }
          },
        },
        {
          label: 'Forward',
          accelerator: 'CmdOrCtrl+]',
          click: () => {
            if (mainWindow && mainWindow.webContents.canGoForward()) {
              mainWindow.webContents.goForward();
            }
          },
        },
        {
          label: 'Home',
          accelerator: 'CmdOrCtrl+Shift+H',
          click: () => {
            if (mainWindow && serverPort) {
              mainWindow.loadURL(`http://127.0.0.1:${serverPort}`);
            }
          },
        },
      ],
    },
    {
      label: 'Window',
      submenu: [
        { role: 'minimize' },
        { role: 'zoom' },
        {
          label: 'Close Window',
          accelerator: 'CmdOrCtrl+W',
          click: () => {
            if (mainWindow) {
              mainWindow.hide();
              updateTrayMenu();
            }
          },
        },
        ...(isMac
          ? [
              { type: 'separator' },
              { role: 'front' },
              { type: 'separator' },
              { role: 'window' },
            ]
          : [{ role: 'close' }]),
      ],
    },
    {
      role: 'help',
      submenu: [
        {
          label: 'Dhikrly Website',
          click: async () => {
            await shell.openExternal('https://dhikrly.com');
          },
        },
        {
          label: 'Settings',
          accelerator: 'CmdOrCtrl+,',
          click: () => {
            if (mainWindow && serverPort) {
              mainWindow.loadURL(`http://127.0.0.1:${serverPort}/settings`);
            }
          },
        },
        {
          label: 'Privacy Policy',
          click: async () => {
            if (mainWindow && serverPort) {
              mainWindow.loadURL(`http://127.0.0.1:${serverPort}/privacy-policy`);
            }
          },
        },
      ],
    },
  ];

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
}

/**
 * Create the main macOS application window
 */
function createWindow(port) {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 960,
    minHeight: 640,
    title: 'Dhikrly',
    icon: appIconNativeImage && !appIconNativeImage.isEmpty() ? appIconNativeImage : appIconPngPath,
    titleBarStyle: 'hiddenInset',
    trafficLightPosition: { x: 18, y: 18 },
    backgroundColor: '#0a0d14',
    show: false,
    paintWhenInitiallyHidden: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      spellcheck: false,
      backgroundThrottling: false,
      autoplayPolicy: 'no-user-gesture-required',
      webSecurity: true,
      enableWebSQL: false,
    },
  });

  // Apply standard Chrome User Agent to avoid Google 403 disallowed_useragent
  mainWindow.webContents.setUserAgent(CHROME_USER_AGENT);

  const appUrl = `http://127.0.0.1:${port}?desktopApp=1`;
  mainWindow.loadURL(appUrl);

  mainWindow.webContents.on('dom-ready', () => {
    mainWindow.webContents
      .executeJavaScript(`
        try {
          window.__IS_DHIKRLY_DMG__ = true;
          document.documentElement.classList.add('desktop-app', 'dhikrly-dmg-app');
        } catch (e) {}
      `)
      .catch(() => {});
  });

  const wasOpenedAsHidden =
    app.getLoginItemSettings().wasOpenedAsHidden || process.argv.includes('--hidden');

  mainWindow.once('ready-to-show', () => {
    if (!wasOpenedAsHidden) {
      mainWindow.show();
    }
    updateTrayMenu();
  });

  // Intercept new window creations (e.g. window.open)
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http://127.0.0.1') || url.startsWith('http://localhost')) {
      return { action: 'allow' };
    }
    shell.openExternal(url);
    return { action: 'deny' };
  });

  // Intercept top-level navigations (e.g. location.href = ...)
  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (url.startsWith(`http://127.0.0.1:${port}`) || url.startsWith(`http://localhost:${port}`)) {
      return;
    }
    event.preventDefault();
    shell.openExternal(url);
  });

  // Intercept window close to keep Dhikrly running quietly in the background on macOS
  mainWindow.on('close', (event) => {
    if (!isQuitting) {
      event.preventDefault();
      mainWindow.hide();
      updateTrayMenu();
      return false;
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
    updateTrayMenu();
  });
}

app.on('before-quit', () => {
  isQuitting = true;
});

app.whenReady().then(async () => {
  session.defaultSession.setUserAgent(CHROME_USER_AGENT);

  // Auto-approve notifications, geolocation, and persistent storage for offline Qur'an packs
  session.defaultSession.setPermissionRequestHandler((webContents, permission, callback) => {
    if (
      permission === 'notifications' ||
      permission === 'geolocation' ||
      permission === 'persistent-storage'
    ) {
      callback(true);
      return;
    }
    callback(false);
  });

  session.defaultSession.setPermissionCheckHandler((webContents, permission) => {
    if (
      permission === 'notifications' ||
      permission === 'geolocation' ||
      permission === 'persistent-storage'
    ) {
      return true;
    }
    return false;
  });

  createMenu();
  createTray();
  setupAutoUpdater();

  // Configure Launch at Login by default on macOS packaged app so notifications work even after rebooting
  try {
    const currentLogin = app.getLoginItemSettings();
    if (app.isPackaged && !currentLogin.openAtLogin) {
      app.setLoginItemSettings({
        openAtLogin: true,
        openAsHidden: true,
      });
      updateTrayMenu();
    }
  } catch (e) {
    console.warn('Could not configure initial login item settings:', e);
  }

  try {
    const port = await startNextServerInProcess();
    createWindow(port);
    if (pendingDeepLinkUrl) {
      handleDeepLink(pendingDeepLinkUrl);
      pendingDeepLinkUrl = null;
    }
  } catch (err) {
    console.error('Failed to start in-process Next.js server:', err);
    app.quit();
    return;
  }

  app.on('activate', () => {
    showMainWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// IPC: Open external link in user's default system browser
ipcMain.on('open-external', (event, url) => {
  if (url) {
    shell.openExternal(url);
  }
});

// IPC: Native macOS Notification Center
ipcMain.handle('show-notification', (event, payload) => {
  return showNativeNotification(payload || {});
});

// IPC: macOS Launch at Login settings
ipcMain.handle('get-login-item-settings', () => {
  try {
    return app.getLoginItemSettings();
  } catch {
    return { openAtLogin: false };
  }
});

ipcMain.handle('set-login-item-settings', (event, { openAtLogin }) => {
  try {
    app.setLoginItemSettings({
      openAtLogin: Boolean(openAtLogin),
      openAsHidden: true,
    });
    updateTrayMenu();
    return app.getLoginItemSettings();
  } catch (e) {
    console.warn('Failed to set login item settings:', e);
    return { openAtLogin: false };
  }
});

// IPC: Show main window
ipcMain.handle('show-main-window', (event, url) => {
  showMainWindow(url);
  return true;
});

// IPC: Auto Updater controls
ipcMain.handle('check-for-updates', async () => {
  if (!app.isPackaged) return { isPackaged: false, status: 'dev' };
  try {
    const result = await autoUpdater.checkForUpdates();
    return { success: true, updateInfo: result?.updateInfo };
  } catch (err) {
    return { success: false, error: err?.message };
  }
});

ipcMain.handle('quit-and-install-update', () => {
  autoUpdater.quitAndInstall();
});

ipcMain.handle('get-update-status', () => {
  return updateStatus;
});
