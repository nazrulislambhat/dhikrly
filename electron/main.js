const { app, BrowserWindow, shell, Menu, ipcMain, session } = require('electron');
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
Object.defineProperty(process, 'title', {
  value: 'Dhikrly',
  writable: false,
  configurable: true,
});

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
const DEDICATED_PORT = 39482;

const CHROME_USER_AGENT =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/133.0.0.0 Safari/537.36';

// Ensure single app instance
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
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

  const appUrl = `http://127.0.0.1:${port}`;
  mainWindow.loadURL(appUrl);

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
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

  mainWindow.on('closed', () => {
    mainWindow = null;
    if (authWindow && !authWindow.isDestroyed()) {
      authWindow.close();
      authWindow = null;
    }
  });
}

app.whenReady().then(async () => {
  session.defaultSession.setUserAgent(CHROME_USER_AGENT);
  createMenu();

  try {
    const port = await startNextServerInProcess();
    createWindow(port);
  } catch (err) {
    console.error('Failed to start in-process Next.js server:', err);
    app.quit();
    return;
  }

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      if (serverPort) {
        createWindow(serverPort);
      }
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

ipcMain.on('open-external', (event, url) => {
  if (url) {
    if (isAuthUrl(url)) {
      handleOAuth(url);
    } else {
      shell.openExternal(url);
    }
  }
});
