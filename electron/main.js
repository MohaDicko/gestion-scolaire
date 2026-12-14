const { app, BrowserWindow, ipcMain, Menu, dialog } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const net = require('node:net');
const crypto = require('node:crypto');
const { spawn } = require('node:child_process');
const http = require('node:http');

let mainWindow = null;
let serverProcess = null;

function writeLog(msg) {
  try {
    const logPath = path.join(app.getPath('userData'), 'desktop.log');
    fs.mkdirSync(path.dirname(logPath), { recursive: true });
    fs.appendFileSync(logPath, `[${new Date().toISOString()}] ${msg}\n`);
  } catch {}
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

function getOrCreateJwtSecret(userDataDir) {
  const cfgPath = path.join(userDataDir, 'desktop-config.json');
  try {
    if (fs.existsSync(cfgPath)) {
      const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
      if (parsed.jwtSecret && parsed.jwtSecret.length >= 32) return parsed.jwtSecret;
    }
  } catch {}
  const jwtSecret = crypto.randomBytes(48).toString('hex');
  fs.writeFileSync(cfgPath, JSON.stringify({ jwtSecret }, null, 2), 'utf8');
  return jwtSecret;
}

function ensureLocalDatabase(userDataDir) {
  const dbPath = path.join(userDataDir, 'cfppas.db');
  if (!fs.existsSync(dbPath)) {
    const templatePath = app.isPackaged
      ? path.join(process.resourcesPath, 'desktop-template.db')
      : path.join(__dirname, '..', 'prisma', 'desktop-template.db');
    if (fs.existsSync(templatePath)) {
      fs.copyFileSync(templatePath, dbPath);
    }
  }
  return dbPath;
}

function waitForServer(url, timeoutMs = 30000) {
  const started = Date.now();
  return new Promise((resolve, reject) => {
    const check = () => {
      http
        .get(url, (res) => {
          res.resume();
          resolve();
        })
        .on('error', () => {
          if (Date.now() - started > timeoutMs) {
            reject(new Error('Délai dépassé lors du démarrage du serveur local.'));
          } else {
            setTimeout(check, 250);
          }
        });
    };
    check();
  });
}

async function startEmbeddedServer() {
  const userDataDir = app.getPath('userData');
  fs.mkdirSync(userDataDir, { recursive: true });

  const dbPath = ensureLocalDatabase(userDataDir);
  const jwtSecret = getOrCreateJwtSecret(userDataDir);
  const port = await getFreePort();

  const standaloneDir = app.isPackaged
    ? path.join(process.resourcesPath, 'standalone')
    : path.join(__dirname, '..', '.next', 'standalone');
  const serverScript = path.join(standaloneDir, 'server.js');

  if (!fs.existsSync(serverScript)) {
    throw new Error(`Serveur standalone introuvable : ${serverScript}`);
  }

  const databaseUrl = `file:${dbPath.replace(/\\/g, '/')}`;

  serverProcess = spawn(process.execPath, [serverScript], {
    cwd: standaloneDir,
    env: {
      ...process.env,
      ELECTRON_RUN_AS_NODE: '1',
      NODE_ENV: 'production',
      PORT: String(port),
      HOSTNAME: '127.0.0.1',
      DATABASE_URL: databaseUrl,
      DIRECT_URL: databaseUrl,
      JWT_SECRET: jwtSecret,
      NEXT_PUBLIC_APP_URL: `http://127.0.0.1:${port}`,
    },
    stdio: 'pipe',
  });

  serverProcess.stderr.on('data', (chunk) => {
    const text = chunk.toString();
    console.error('[Embedded Next.js]', text);
    writeLog(`[server stderr] ${text.trim()}`);
  });
  serverProcess.on('exit', (code, signal) => {
    writeLog(`[server exit] code=${code} signal=${signal}`);
  });

  const baseUrl = `http://127.0.0.1:${port}`;
  writeLog(`Waiting for server at ${baseUrl}/login ...`);
  await waitForServer(`${baseUrl}/login`);
  writeLog(`Server ready at ${baseUrl}`);
  return baseUrl;
}

function buildAppMenu() {
  const template = [
    {
      label: 'Fichier',
      submenu: [
        {
          label: 'Imprimer la page',
          accelerator: 'CmdOrCtrl+P',
          click: () => mainWindow?.webContents.print({ printBackground: true }),
        },
        {
          label: 'Ouvrir dossier de la base locale',
          click: () => {
            const { shell } = require('electron');
            shell.showItemInFolder(path.join(app.getPath('userData'), 'cfppas.db'));
          },
        },
        { type: 'separator' },
        { role: 'quit', label: 'Quitter' },
      ],
    },
    {
      label: 'Affichage',
      submenu: [
        { role: 'reload', label: 'Actualiser' },
        { role: 'forceReload', label: 'Forcer l’actualisation' },
        { type: 'separator' },
        { role: 'resetZoom', label: 'Zoom normal' },
        { role: 'zoomIn', label: 'Zoom avant' },
        { role: 'zoomOut', label: 'Zoom arrière' },
        { type: 'separator' },
        { role: 'togglefullscreen', label: 'Plein écran' },
      ],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

async function createWindow() {
  buildAppMenu();

  mainWindow = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 1024,
    minHeight: 700,
    title: 'CFP-PAS Gao • Gestion Scolaire (Hors-ligne)',
    icon: path.join(__dirname, 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
    show: true,
  });

  mainWindow.loadURL(
    'data:text/html;charset=utf-8,' +
      encodeURIComponent(
        '<!doctype html><html><body style="margin:0;font-family:sans-serif;background:#064e3b;color:#fff;display:flex;align-items:center;justify-content:center;height:100vh;flex-direction:column;gap:12px;"><h2 style="margin:0;">CFP-PAS Gao ERP</h2><p style="margin:0;opacity:.85;">Démarrage du serveur local hors-ligne...</p></body></html>'
      )
  );

  try {
    const baseUrl = await startEmbeddedServer();
    writeLog(`Loading URL ${baseUrl}`);
    await mainWindow.loadURL(baseUrl);
    writeLog('Loaded URL successfully');
  } catch (err) {
    if (serverProcess) {
      serverProcess.kill();
      serverProcess = null;
    }
    writeLog(`Startup error: ${err instanceof Error ? err.stack || err.message : String(err)}`);
    dialog.showErrorBox(
      'Erreur de démarrage CFP-PAS Gao',
      err instanceof Error ? err.message : String(err)
    );
    app.quit();
  }
}

ipcMain.handle('desktop:print', () => {
  mainWindow?.webContents.print({ printBackground: true });
});

ipcMain.handle('desktop:db-path', () => path.join(app.getPath('userData'), 'cfppas.db'));

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (serverProcess) {
    serverProcess.kill();
    serverProcess = null;
  }
  app.quit();
});

app.on('before-quit', () => {
  if (serverProcess) {
    serverProcess.kill();
    serverProcess = null;
  }
});
