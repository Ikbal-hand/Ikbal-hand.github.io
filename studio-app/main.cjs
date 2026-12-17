const { app, BrowserWindow, ipcMain, dialog, shell, safeStorage, clipboard } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const net = require('net');
const { spawn, execFile } = require('child_process');

const IS_WIN = process.platform === 'win32';
const NPM_CMD = IS_WIN ? 'npm.cmd' : 'npm';
const CODE_CMD = IS_WIN ? 'code.cmd' : 'code';

let mainWindow = null;
let devServerProc = null;

function getConfigPath() {
  return path.join(app.getPath('userData'), 'studio-config.json');
}

function readConfig() {
  try {
    const p = getConfigPath();
    if (!fs.existsSync(p)) return {};
    return JSON.parse(fs.readFileSync(p, 'utf8'));
  } catch {
    return {};
  }
}

function writeConfig(next) {
  const current = readConfig();
  const merged = { ...current, ...next };
  fs.writeFileSync(getConfigPath(), JSON.stringify(merged, null, 2), 'utf8');
}

function detectRepoRoot() {
  const cfg = readConfig();
  if (cfg.repoRoot && fs.existsSync(path.join(cfg.repoRoot, 'keystatic.config.ts'))) {
    return cfg.repoRoot;
  }

  const candidates = [
    path.resolve(__dirname, '..'),
    process.cwd(),
    path.join(os.homedir(), 'Documents', 'Portofolio'),
  ];

  for (const base of candidates) {
    let cur = base;
    for (let i = 0; i < 4; i++) {
      if (
        fs.existsSync(path.join(cur, 'package.json')) &&
        fs.existsSync(path.join(cur, 'keystatic.config.ts'))
      ) {
        return cur;
      }
      const parent = path.dirname(cur);
      if (parent === cur) break;
      cur = parent;
    }
  }
  return '';
}

function getZoomFactor() {
  const cfg = readConfig();
  const z = typeof cfg.zoomFactor === 'number' ? cfg.zoomFactor : 1.0;
  return Math.min(1.8, Math.max(0.6, Math.round(z * 100) / 100));
}

function applyZoom(factor) {
  const clamped = Math.min(1.8, Math.max(0.6, Math.round(factor * 100) / 100));
  writeConfig({ zoomFactor: clamped });
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.setZoomFactor(clamped);
    mainWindow.webContents.send('studio:zoomChanged', Math.round(clamped * 100));
  }
  return Math.round(clamped * 100);
}

function getRepoRoot() {
  const root = detectRepoRoot();
  if (!root) {
    throw new Error('Portfolio repository folder not set. Click "Select Repo" in the top bar.');
  }
  return root;
}

function getGeminiKey() {
  const cfg = readConfig();
  if (cfg.geminiApiKeyEnc && safeStorage.isEncryptionAvailable()) {
    try {
      return safeStorage.decryptString(Buffer.from(cfg.geminiApiKeyEnc, 'base64'));
    } catch {
      return '';
    }
  }
  return cfg.geminiApiKeyPlain || '';
}

function saveGeminiKey(rawKey) {
  const trimmed = String(rawKey || '').trim();
  if (!trimmed) {
    writeConfig({ geminiApiKeyEnc: '', geminiApiKeyPlain: '' });
    return;
  }
  if (safeStorage.isEncryptionAvailable()) {
    const enc = safeStorage.encryptString(trimmed).toString('base64');
    writeConfig({ geminiApiKeyEnc: enc, geminiApiKeyPlain: '' });
  } else {
    writeConfig({ geminiApiKeyPlain: trimmed, geminiApiKeyEnc: '' });
  }
}

function sendLog(line) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('studio:log', `[${new Date().toTimeString().slice(0, 8)}] ${line}`);
  }
}

function isPortOpen(port) {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    socket.setTimeout(250);
    socket.once('connect', () => {
      socket.destroy();
      resolve(true);
    });
    socket.once('timeout', () => {
      socket.destroy();
      resolve(false);
    });
    socket.once('error', () => {
      socket.destroy();
      resolve(false);
    });
    socket.connect(port, '127.0.0.1');
  });
}

function runExec(cmd, args, cwd, useShell = false) {
  return new Promise((resolve) => {
    execFile(
      cmd,
      args,
      {
        cwd: cwd || undefined,
        shell: useShell,
        windowsHide: true,
        maxBuffer: 1024 * 1024 * 4,
      },
      (error, stdout, stderr) => {
        resolve({
          exitCode: error && typeof error.code === 'number' ? error.code : error ? 1 : 0,
          output: `${stdout || ''}\n${stderr || ''}`.trim(),
        });
      }
    );
  });
}

function getSshPaths() {
  const sshDir = path.join(os.homedir(), '.ssh');
  const keyPath = path.join(sshDir, 'id_ed25519_portfolio');
  return {
    sshDir,
    keyPath,
    pubPath: `${keyPath}.pub`,
    configPath: path.join(sshDir, 'config'),
  };
}

function ensureSshConfig(sshPaths) {
  const block = [
    'Host github.com',
    '  HostName github.com',
    '  User git',
    `  IdentityFile ${sshPaths.keyPath.replace(/\\/g, '/')}`,
    '  IdentitiesOnly yes',
    '',
  ].join('\n');

  if (!fs.existsSync(sshPaths.configPath)) {
    fs.writeFileSync(sshPaths.configPath, block, { encoding: 'utf8', mode: 0o600 });
    return;
  }

  const existing = fs.readFileSync(sshPaths.configPath, 'utf8');
  if (!existing.includes('id_ed25519_portfolio')) {
    fs.writeFileSync(
      sshPaths.configPath,
      `${existing.trimEnd()}\n\n${block}`,
      { encoding: 'utf8', mode: 0o600 }
    );
  }
}

async function callGemini(prompt) {
  const apiKey = getGeminiKey();
  if (!apiKey) {
    throw new Error('Gemini API Key is not set. Save your key in the AI Agent tab.');
  }

  const resp = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
    },
    body: JSON.stringify({
      model: 'gemini-3.6-flash',
      input: {
        parts: [{ text: prompt }],
      },
    }),
  });

  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    throw new Error(`Gemini HTTP ${resp.status}: ${JSON.stringify(data)}`);
  }

  const chunks = [];
  if (Array.isArray(data.outputs)) {
    for (const item of data.outputs) {
      if (typeof item.text === 'string') {
        chunks.push(item.text);
      } else if (Array.isArray(item.parts)) {
        for (const p of item.parts) {
          if (typeof p.text === 'string') chunks.push(p.text);
        }
      }
    }
  }
  return chunks.join('\n').trim();
}

function stopDevServer() {
  if (!devServerProc) return;
  try {
    if (IS_WIN) {
      execFile('taskkill.exe', ['/PID', String(devServerProc.pid), '/T', '/F'], { windowsHide: true });
    } else {
      process.kill(-devServerProc.pid, 'SIGTERM');
    }
    sendLog('[CMS] Local Astro + Keystatic server stopped.');
  } catch {}
  devServerProc = null;
}

function createWindow() {
  const winOpts = {
    width: 1220,
    height: 800,
    minWidth: 980,
    minHeight: 660,
    backgroundColor: '#0D0D0F',
    icon: path.join(__dirname, 'build', IS_WIN ? 'icon.ico' : 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webviewTag: false,
    },
  };

  if (IS_WIN || process.platform === 'darwin') {
    winOpts.titleBarStyle = 'hidden';
    winOpts.titleBarOverlay = {
      color: '#0D0D0F',
      symbolColor: '#FAFAFA',
      height: 42,
    };
  }

  mainWindow = new BrowserWindow(winOpts);
  mainWindow.setMenuBarVisibility(false);

  mainWindow.webContents.on('did-finish-load', () => {
    const z = getZoomFactor();
    mainWindow.webContents.setZoomFactor(z);
    mainWindow.webContents.send('studio:zoomChanged', Math.round(z * 100));
  });

  mainWindow.webContents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown') return;
    if (!(input.control || input.meta)) return;

    if (input.key === '+' || input.key === '=' || input.code === 'NumpadAdd') {
      event.preventDefault();
      applyZoom(getZoomFactor() + 0.1);
    } else if (input.key === '-' || input.key === '_' || input.code === 'NumpadSubtract') {
      event.preventDefault();
      applyZoom(getZoomFactor() - 0.1);
    } else if (input.key === '0' || input.code === 'Numpad0') {
      event.preventDefault();
      applyZoom(1.0);
    } else if (input.key === '\\') {
      event.preventDefault();
      mainWindow.webContents.send('studio:toggleFocus');
    }
  });

  mainWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'));
}

if (IS_WIN) {
  app.setAppUserModelId('dev.ikbal.portfoliostudio');
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  stopDevServer();
  if (process.platform !== 'darwin') app.quit();
});

// --- IPC Handlers ---

ipcMain.handle('studio:getStatus', async () => {
  const repoRoot = detectRepoRoot();
  const serverRunning = await isPortOpen(4321);
  const sshPaths = getSshPaths();
  const sshExists = fs.existsSync(sshPaths.pubPath);
  const sshPubKey = sshExists ? fs.readFileSync(sshPaths.pubPath, 'utf8').trim() : '';

  let gitRemote = '';
  let gitStatus = '';
  if (repoRoot) {
    const r = await runExec('git', ['remote', 'get-url', 'origin'], repoRoot);
    gitRemote = r.exitCode === 0 ? r.output : '';
    const s = await runExec('git', ['status', '--short'], repoRoot);
    gitStatus = s.exitCode === 0 ? s.output : '';
  }

  return {
    platform: process.platform,
    repoRoot,
    serverRunning,
    gitRemote,
    gitStatus,
    sshExists,
    sshPubKey,
    sshPubPath: sshPaths.pubPath,
    hasGeminiKey: Boolean(getGeminiKey()),
    encryptionAvailable: safeStorage.isEncryptionAvailable(),
    zoomPercent: Math.round(getZoomFactor() * 100),
  };
});

ipcMain.handle('studio:setZoom', async (_event, action) => {
  const current = getZoomFactor();
  if (action === 'in') return { zoomPercent: applyZoom(current + 0.1) };
  if (action === 'out') return { zoomPercent: applyZoom(current - 0.1) };
  return { zoomPercent: applyZoom(1.0) };
});

ipcMain.handle('studio:pull', async () => {
  const repoRoot = getRepoRoot();
  sendLog('[GIT] Pulling latest changes from origin/main...');
  const res = await runExec('git', ['pull', '--rebase', '--autostash', 'origin', 'main'], repoRoot);
  sendLog(res.exitCode === 0 ? `[OK] ${res.output || 'Already up to date.'}` : `[ERR] Pull failed:\n${res.output}`);
  return res;
});

ipcMain.handle('studio:openFolder', async (_event, target) => {
  const repoRoot = getRepoRoot();
  let dir = repoRoot;
  if (target === 'content') {
    dir = path.join(repoRoot, 'src', 'content');
  } else if (target === 'images') {
    dir = path.join(repoRoot, 'public', 'images');
  }
  fs.mkdirSync(dir, { recursive: true });
  await shell.openPath(dir);
  return { ok: true, dir };
});

ipcMain.handle('studio:pickRepoFolder', async () => {
  const res = await dialog.showOpenDialog(mainWindow, {
    title: 'Select Portfolio Repository Folder',
    properties: ['openDirectory'],
  });
  if (res.canceled || res.filePaths.length === 0) return { canceled: true };
  const chosen = res.filePaths[0];
  if (!fs.existsSync(path.join(chosen, 'keystatic.config.ts'))) {
    throw new Error('Selected folder does not contain keystatic.config.ts');
  }
  writeConfig({ repoRoot: chosen });
  sendLog(`[CFG] Repository set to: ${chosen}`);
  return { canceled: false, repoRoot: chosen };
});

ipcMain.handle('studio:startServer', async () => {
  const repoRoot = getRepoRoot();
  if (await isPortOpen(4321)) {
    sendLog('[CMS] Port 4321 is already running.');
    return { ok: true };
  }

  devServerProc = spawn(NPM_CMD, ['run', 'dev'], {
    cwd: repoRoot,
    shell: IS_WIN,
    detached: !IS_WIN,
    windowsHide: true,
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  devServerProc.stdout.on('data', (d) => {
    const text = d.toString().trim();
    if (text) sendLog(`[astro] ${text}`);
  });
  devServerProc.stderr.on('data', (d) => {
    const text = d.toString().trim();
    if (text) sendLog(`[astro] ${text}`);
  });
  devServerProc.on('exit', (code) => {
    sendLog(`[CMS] Server exited with code ${code}`);
    devServerProc = null;
  });

  sendLog('[CMS] Starting local Astro + Keystatic server on http://localhost:4321...');
  return { ok: true };
});

ipcMain.handle('studio:stopServer', async () => {
  stopDevServer();
  return { ok: true };
});

ipcMain.handle('studio:verifyBuild', async () => {
  const repoRoot = getRepoRoot();
  sendLog('[BUILD] Running production build check...');
  const res = await runExec(NPM_CMD, ['run', 'build'], repoRoot, IS_WIN);
  sendLog(res.exitCode === 0 ? '[OK] Production build succeeded!' : `[ERR] Build failed:\n${res.output}`);
  return res;
});

ipcMain.handle('studio:publish', async (_event, rawMsg) => {
  const repoRoot = getRepoRoot();
  const msg = String(rawMsg || '').trim() || 'chore: update portfolio content';

  sendLog('[GIT] Staging changes...');
  const addRes = await runExec('git', ['add', '-A'], repoRoot);
  if (addRes.exitCode !== 0) {
    sendLog(`[ERR] git add failed: ${addRes.output}`);
    return addRes;
  }

  const stRes = await runExec('git', ['status', '--short'], repoRoot);
  if (stRes.output) {
    const commitRes = await runExec('git', ['commit', '-m', msg], repoRoot);
    sendLog(`[GIT] ${commitRes.output}`);
    if (commitRes.exitCode !== 0) return commitRes;
  } else {
    sendLog('[GIT] Working tree clean; pushing existing commits if any...');
  }

  sendLog('[GIT] Pushing to origin/main...');
  const pushRes = await runExec('git', ['push', '-u', 'origin', 'main'], repoRoot);
  sendLog(
    pushRes.exitCode === 0
      ? '[OK] Pushed to GitHub! Actions will deploy live in ~1 minute.'
      : `[ERR] Push failed:\n${pushRes.output}`
  );
  return pushRes;
});

ipcMain.handle('studio:generateSshKey', async (_event, forceOverwrite = false) => {
  const sshPaths = getSshPaths();
  if (!fs.existsSync(sshPaths.sshDir)) {
    fs.mkdirSync(sshPaths.sshDir, { recursive: true, mode: 0o700 });
  }

  if (fs.existsSync(sshPaths.keyPath)) {
    if (!forceOverwrite) {
      ensureSshConfig(sshPaths);
      return {
        existed: true,
        pubKey: fs.readFileSync(sshPaths.pubPath, 'utf8').trim(),
      };
    }
    fs.unlinkSync(sshPaths.keyPath);
    if (fs.existsSync(sshPaths.pubPath)) fs.unlinkSync(sshPaths.pubPath);
  }

  const res = await runExec('ssh-keygen', [
    '-t',
    'ed25519',
    '-C',
    'ikbalhand13@gmail.com',
    '-f',
    sshPaths.keyPath,
    '-N',
    '',
  ]);
  if (res.exitCode !== 0) {
    throw new Error(`ssh-keygen failed: ${res.output}`);
  }
  if (!IS_WIN) {
    fs.chmodSync(sshPaths.keyPath, 0o600);
  }
  ensureSshConfig(sshPaths);
  const pubKey = fs.readFileSync(sshPaths.pubPath, 'utf8').trim();
  sendLog('[SSH] Generated ed25519 key & configured ~/.ssh/config');
  return { existed: false, pubKey };
});

ipcMain.handle('studio:copyText', async (_event, text) => {
  clipboard.writeText(String(text || ''));
  return { ok: true };
});

ipcMain.handle('studio:testSsh', async () => {
  sendLog('[SSH] Testing connection to git@github.com...');
  const res = await runExec('ssh', [
    '-T',
    '-o',
    'BatchMode=yes',
    '-o',
    'StrictHostKeyChecking=accept-new',
    'git@github.com',
  ]);
  sendLog(`[SSH] ${res.output}`);
  return res;
});

ipcMain.handle('studio:setRemote', async (_event, rawUrl) => {
  const repoRoot = getRepoRoot();
  const url = String(rawUrl || '').trim();
  if (!url.startsWith('git@github.com:') && !url.startsWith('https://github.com/')) {
    throw new Error('Remote URL must start with git@github.com: or https://github.com/');
  }
  const res = await runExec('git', ['remote', 'set-url', 'origin', url], repoRoot);
  sendLog(res.exitCode === 0 ? `[GIT] Remote origin set to ${url}` : `[ERR] ${res.output}`);
  return res;
});

ipcMain.handle('studio:saveGeminiKey', async (_event, rawKey) => {
  saveGeminiKey(rawKey);
  sendLog('[AI] Gemini API key saved securely on this device.');
  return { ok: true };
});

ipcMain.handle('studio:aiCommitMsg', async () => {
  const repoRoot = getRepoRoot();
  const st = await runExec('git', ['status', '--short'], repoRoot);
  if (!st.output) {
    throw new Error('Working tree is clean — no changes to summarize.');
  }
  sendLog('[AI] Asking Gemini 3.6 Flash for commit message...');
  const prompt =
    'Write one concise conventional git commit message (e.g. feat: ..., content: ..., fix: ...) under 72 characters for these changed files. Return ONLY the commit message without quotes:\n\n' +
    st.output;
  const raw = await callGemini(prompt);
  const msg = raw.split(/\r?\n/)[0].replace(/^["'`]+|["'`]+$/g, '').trim();
  sendLog(`[AI] Suggested commit: ${msg}`);
  return { message: msg };
});

ipcMain.handle('studio:aiGenerateDraft', async (_event, payload) => {
  const repoRoot = getRepoRoot();
  const collection = payload && payload.collection ? String(payload.collection) : 'posts';
  const userPrompt = payload && payload.prompt ? String(payload.prompt).trim() : '';
  const rawSlug = payload && payload.slug ? String(payload.slug).trim() : '';

  if (!userPrompt) {
    throw new Error('Please describe what content the AI Agent should write.');
  }

  let folder = 'posts';
  let schemaHint =
    'YAML frontmatter keys: title, excerpt, publishedDate (YYYY-MM-DD), category (Engineering|Architecture|Cybersecurity|Career), readingTime (e.g. 4 min read), draft (true), tags (YAML list).';

  if (collection === 'catalog') {
    folder = 'catalog';
    schemaHint =
      'YAML frontmatter keys: title, kind (product|service), tagline, price (e.g. Rp 1.500.000), priceNote (e.g. Per project), badge, available (true), featured (true), order (10), features (YAML list of 4 short items), ctaLabel (Order via WhatsApp), orderUrl ("").';
  } else if (collection === 'projects') {
    folder = 'projects';
    schemaHint =
      'YAML frontmatter keys: title, tagline, category (saas|web|mobile|freelance|security|ml), status (Production|Active|Completed|Research), featured (true), order (10), period, role, client, techStack (YAML list), liveUrl (""), repoUrl (https://github.com/Ikbal-hand).';
  }

  const today = new Date().toISOString().slice(0, 10);
  const fullPrompt = `Generate a complete Keystatic Markdown file starting with --- YAML frontmatter --- followed by clean Markdown sections. Today's date is ${today}. ${schemaHint} Do NOT wrap the response in code fences. Request:\n${userPrompt}`;

  sendLog(`[AI] Generating ${folder} draft via Gemini 3.6 Flash...`);
  let md = await callGemini(fullPrompt);
  md = md.replace(/^```[a-zA-Z]*\s*/, '').replace(/\s*```$/, '').trim() + '\n';

  let slug = rawSlug;
  if (!slug) {
    const match = md.match(/^title:\s*(.+)$/m);
    const titleSeed = match ? match[1] : `ai-draft-${Date.now()}`;
    slug = titleSeed
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  } else {
    slug = slug
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }
  if (!slug) slug = `ai-draft-${Date.now()}`;

  const targetDir = path.join(repoRoot, 'src', 'content', folder);
  fs.mkdirSync(targetDir, { recursive: true });
  const targetFile = path.join(targetDir, `${slug}.md`);
  fs.writeFileSync(targetFile, md, 'utf8');

  sendLog(`[AI] Saved draft: ${targetFile}`);
  return { filePath: targetFile, slug, preview: md };
});

ipcMain.handle('studio:openExternal', async (_event, url) => {
  const allowedPrefixes = [
    'http://localhost:4321',
    'http://127.0.0.1:4321',
    'https://github.com',
    'https://ikbal-hand.github.io',
    'https://aistudio.google.com',
  ];
  const target = String(url || '');
  if (!allowedPrefixes.some((p) => target.startsWith(p))) {
    throw new Error('Blocked external URL');
  }
  await shell.openExternal(target);
  return { ok: true };
});

ipcMain.handle('studio:openVsCode', async () => {
  const repoRoot = getRepoRoot();
  spawn(CODE_CMD, ['.'], {
    cwd: repoRoot,
    shell: IS_WIN,
    detached: true,
    stdio: 'ignore',
  }).unref();
  return { ok: true };
});
