const { app, BrowserWindow, shell, Menu, ipcMain, session, Notification, Tray, nativeImage } = require('electron');
const path = require('path');
const http = require('http');
const net = require('net');

// Set application name early
app.name = 'Dhikrly';
if (app.setName) {
  app.setName('Dhikrly');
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
let authWindow = null;
let serverPort = null;
let isQuitting = false;
let tray = null;
const DEDICATED_PORT = 39482;

const CHROME_USER_AGENT =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/133.0.0.0 Safari/537.36';

/**
 * Show and focus the main window, optionally navigating to a specific URL
 */
function showMainWindow(url) {
  if (!mainWindow || mainWindow.isDestroyed()) {
    if (serverPort) createWindow(serverPort);
    return;
  }
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.show();
  mainWindow.focus();
  if (url && serverPort) {
    const targetUrl = url.startsWith('http') ? url : `http://127.0.0.1:${serverPort}${url}`;
    mainWindow.loadURL(targetUrl);
  }
  updateTrayMenu();
}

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

/**
 * Display a native macOS notification via Notification Center
 */
function showNativeNotification({ title, body, icon, url, silent }) {
  if (!Notification.isSupported()) {
    return false;
  }

  const defaultIcon = path.join(__dirname, '..', 'build', 'icon.icns');
  const notif = new Notification({
    title: title || 'Dhikrly',
    body: body || '',
    icon: icon || defaultIcon,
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
 * Rebuild the Tray context menu with dynamic state (open/hide, login item)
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
  app.on('second-instance', () => {
    showMainWindow();
  });
}

/**
 * Check if a URL belongs to OAuth / Authentication flow
 */
function isAuthUrl(rawUrl) {
  try {
    const u = new URL(rawUrl);
    const host = u.hostname.toLowerCase();
    const pathname = u.pathname.toLowerCase();
    return (
      host.endsWith('supabase.co') ||
      host === 'accounts.google.com' ||
      (host.endsWith('google.com') && (pathname.includes('/auth') || pathname.includes('/signin') || pathname.includes('/oauth')))
    );
  } catch {
    return false;
  }
}

/**
 * Handle OAuth login in a dedicated modal window with clean Chrome user agent
 */
function handleOAuth(authUrl) {
  if (authWindow && !authWindow.isDestroyed()) {
    authWindow.focus();
    authWindow.loadURL(authUrl);
    return;
  }

  authWindow = new BrowserWindow({
    width: 520,
    height: 700,
    parent: mainWindow || undefined,
    modal: true,
    title: 'Sign in with Google — Dhikrly',
    backgroundColor: '#0a0d14',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      spellcheck: false,
    },
  });

  authWindow.webContents.setUserAgent(CHROME_USER_AGENT);

  const checkRedirect = (event, targetUrl) => {
    if (
      targetUrl.startsWith(`http://127.0.0.1:${serverPort}/auth/callback`) ||
      targetUrl.startsWith(`http://localhost:${serverPort}/auth/callback`)
    ) {
      event.preventDefault();
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.loadURL(targetUrl);
        mainWindow.focus();
      }
      if (authWindow && !authWindow.isDestroyed()) {
        authWindow.close();
      }
      authWindow = null;
    }
  };

  authWindow.webContents.on('will-redirect', checkRedirect);
  authWindow.webContents.on('will-navigate', checkRedirect);

  authWindow.on('closed', () => {
    authWindow = null;
  });

  authWindow.loadURL(authUrl);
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
    if (isAuthUrl(url)) {
      handleOAuth(url);
      return { action: 'deny' };
    }
    shell.openExternal(url);
    return { action: 'deny' };
  });

  // Intercept top-level navigations (e.g. location.href = ...)
  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (url.startsWith(`http://127.0.0.1:${port}`) || url.startsWith(`http://localhost:${port}`)) {
      return;
    }
    if (isAuthUrl(url)) {
      event.preventDefault();
      handleOAuth(url);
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
    if (authWindow && !authWindow.isDestroyed()) {
      authWindow.close();
      authWindow = null;
    }
    updateTrayMenu();
  });
}

app.on('before-quit', () => {
  isQuitting = true;
});

app.whenReady().then(async () => {
  session.defaultSession.setUserAgent(CHROME_USER_AGENT);
  createMenu();
  createTray();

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

// IPC: Open external link or auth flow
ipcMain.on('open-external', (event, url) => {
  if (url) {
    if (isAuthUrl(url)) {
      handleOAuth(url);
    } else {
      shell.openExternal(url);
    }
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
