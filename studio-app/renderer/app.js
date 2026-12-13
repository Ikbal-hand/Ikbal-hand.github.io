const api = window.studio;

const sidebar = document.getElementById('sidebar');
const terminalPanel = document.getElementById('terminal-panel');
const terminalLastLine = document.getElementById('terminal-last-line');
const btnFocusMode = document.getElementById('btn-focus-mode');
const btnToggleTerminal = document.getElementById('btn-toggle-terminal');
const btnZoomReset = document.getElementById('btn-zoom-reset');

const repoPill = document.getElementById('repo-pill');
const serverBadge = document.getElementById('server-badge');
const platformLabel = document.getElementById('platform-label');
const gitRemoteLabel = document.getElementById('git-remote-label');
const gitStatusBox = document.getElementById('git-status-box');
const inputCommitMsg = document.getElementById('input-commit-msg');

const cmsOfflineState = document.getElementById('cms-offline-state');
const cmsIframe = document.getElementById('cms-iframe');

const previewOfflineState = document.getElementById('preview-offline-state');
const previewOnlineWrap = document.getElementById('preview-online-wrap');
const previewStage = document.getElementById('preview-stage');
const previewIframe = document.getElementById('preview-iframe');
const selectPreviewRoute = document.getElementById('select-preview-route');
const btnVpDesktop = document.getElementById('btn-vp-desktop');
const btnVpMobile = document.getElementById('btn-vp-mobile');

const sshStatusLabel = document.getElementById('ssh-status-label');
const txtSshPub = document.getElementById('txt-ssh-pub');
const inputSshRemote = document.getElementById('input-ssh-remote');

const aiKeyStatus = document.getElementById('ai-key-status');
const inputGeminiKey = document.getElementById('input-gemini-key');
const selectCollection = document.getElementById('select-collection');
const inputAiSlug = document.getElementById('input-ai-slug');
const txtAiPrompt = document.getElementById('txt-ai-prompt');
const aiPreviewBox = document.getElementById('ai-preview-box');

const terminalLog = document.getElementById('terminal-log');
const toastContainer = document.getElementById('toast-container');

function showToast(message, type = 'info') {
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = message;
  toastContainer.appendChild(el);
  setTimeout(() => {
    el.remove();
  }, 3000);
}

function appendLog(line) {
  terminalLog.textContent += `${line}\n`;
  terminalLog.scrollTop = terminalLog.scrollHeight;
  terminalLastLine.textContent = line;
}

api.onLog((line) => appendLog(line));
api.onZoomChanged((pct) => {
  btnZoomReset.textContent = `${pct}%`;
});

let focusActive = false;
function setFocusMode(enabled) {
  focusActive = enabled;
  sidebar.classList.toggle('collapsed', enabled);
  terminalPanel.classList.toggle('collapsed', enabled);
  btnFocusMode.classList.toggle('active-toggle', enabled);
  btnToggleTerminal.textContent = enabled ? 'Expand' : 'Collapse';
}

api.onToggleFocus(() => setFocusMode(!focusActive));

document.getElementById('btn-toggle-sidebar').addEventListener('click', () => {
  sidebar.classList.toggle('collapsed');
});

btnFocusMode.addEventListener('click', () => {
  setFocusMode(!focusActive);
});

btnToggleTerminal.addEventListener('click', () => {
  const collapsed = terminalPanel.classList.toggle('collapsed');
  btnToggleTerminal.textContent = collapsed ? 'Expand' : 'Collapse';
});

document.getElementById('btn-zoom-out').addEventListener('click', () => api.setZoom('out'));
document.getElementById('btn-zoom-in').addEventListener('click', () => api.setZoom('in'));
btnZoomReset.addEventListener('click', () => api.setZoom('reset'));

function switchTab(tabId) {
  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === tabId);
  });
  document.querySelectorAll('.tab-panel').forEach((panel) => {
    panel.classList.toggle('active', panel.id === `tab-${tabId}`);
  });
}

document.querySelectorAll('.nav-item').forEach((btn) => {
  btn.addEventListener('click', () => switchTab(btn.dataset.tab));
});

async function refreshStatus() {
  try {
    const st = await api.getStatus();
    repoPill.textContent = st.repoRoot || 'No repo selected';
    repoPill.title = st.repoRoot || '';
    platformLabel.textContent = `Platform: ${st.platform}`;
    if (st.zoomPercent) btnZoomReset.textContent = `${st.zoomPercent}%`;

    serverBadge.textContent = st.serverRunning ? '● RUNNING :4321' : '○ STOPPED';
    serverBadge.className = `status-pill ${st.serverRunning ? 'running' : 'stopped'}`;

    if (st.serverRunning) {
      cmsOfflineState.classList.add('hidden');
      cmsIframe.classList.remove('hidden');
      if (!cmsIframe.src || cmsIframe.src === 'about:blank') {
        cmsIframe.src = 'http://localhost:4321/keystatic';
      }

      previewOfflineState.classList.add('hidden');
      previewOnlineWrap.classList.remove('hidden');
      if (!previewIframe.src || previewIframe.src === 'about:blank') {
        previewIframe.src = `http://localhost:4321${selectPreviewRoute.value}`;
      }
    } else {
      cmsOfflineState.classList.remove('hidden');
      cmsIframe.classList.add('hidden');
      previewOfflineState.classList.remove('hidden');
      previewOnlineWrap.classList.add('hidden');
    }

    gitRemoteLabel.textContent = `Remote: ${st.gitRemote || '(not set)'}`;
    gitStatusBox.textContent = st.gitStatus || 'Working tree clean — no pending changes.';

    if (st.sshExists) {
      sshStatusLabel.textContent = `SSH Key Ready: ${st.sshPubPath}`;
      txtSshPub.value = st.sshPubKey;
    } else {
      sshStatusLabel.textContent = 'No portfolio SSH key yet — click Generate Key';
      txtSshPub.value = '';
    }

    aiKeyStatus.textContent = st.hasGeminiKey
      ? `API Key configured (${st.encryptionAvailable ? 'OS-encrypted' : 'local'})`
      : 'No API Key saved yet';
  } catch (err) {
    appendLog(`[ERR] ${err.message}`);
  }
}

document.getElementById('btn-pick-repo').addEventListener('click', async () => {
  try {
    const res = await api.pickRepoFolder();
    if (!res.canceled) {
      showToast('Repository folder updated ✓', 'success');
      await refreshStatus();
    }
  } catch (err) {
    showToast(err.message, 'error');
    appendLog(`[ERR] ${err.message}`);
  }
});

async function handleStartServer() {
  await api.startServer();
  showToast('Starting CMS server on :4321...');
  setTimeout(refreshStatus, 2000);
}

document.getElementById('btn-start-server').addEventListener('click', handleStartServer);
document.getElementById('btn-start-from-cms').addEventListener('click', handleStartServer);
document.getElementById('btn-start-from-preview').addEventListener('click', handleStartServer);

document.getElementById('btn-stop-server').addEventListener('click', async () => {
  await api.stopServer();
  cmsIframe.src = 'about:blank';
  previewIframe.src = 'about:blank';
  showToast('CMS server stopped');
  await refreshStatus();
});

// Live Preview Controls
selectPreviewRoute.addEventListener('change', () => {
  previewIframe.src = `http://localhost:4321${selectPreviewRoute.value}`;
});

document.getElementById('btn-preview-reload').addEventListener('click', () => {
  previewIframe.src = `http://localhost:4321${selectPreviewRoute.value}`;
});

document.getElementById('btn-preview-ext').addEventListener('click', () => {
  api.openExternal(`http://localhost:4321${selectPreviewRoute.value}`);
});

btnVpDesktop.addEventListener('click', () => {
  previewStage.classList.remove('mobile');
  btnVpDesktop.className = 'btn btn-red btn-sm';
  btnVpMobile.className = 'btn btn-dark btn-sm';
});

btnVpMobile.addEventListener('click', () => {
  previewStage.classList.add('mobile');
  btnVpMobile.className = 'btn btn-red btn-sm';
  btnVpDesktop.className = 'btn btn-dark btn-sm';
});

// Shortcuts
document.getElementById('btn-open-cms-ext').addEventListener('click', () => {
  api.openExternal('http://localhost:4321/keystatic');
});

document.getElementById('btn-open-preview').addEventListener('click', () => {
  api.openExternal('http://localhost:4321/');
});

document.getElementById('btn-open-live').addEventListener('click', () => {
  api.openExternal('https://ikbal-hand.github.io/');
});

document.getElementById('btn-open-vscode').addEventListener('click', () => {
  api.openVsCode();
});

document.getElementById('btn-open-content').addEventListener('click', () => {
  api.openFolder('content');
});

document.getElementById('btn-open-images').addEventListener('click', () => {
  api.openFolder('images');
});

// Git Actions
document.getElementById('btn-refresh-git').addEventListener('click', refreshStatus);

document.getElementById('btn-git-pull').addEventListener('click', async (e) => {
  const btn = e.currentTarget;
  btn.disabled = true;
  try {
    const res = await api.pull();
    showToast(res.exitCode === 0 ? 'Pulled latest from GitHub ✓' : 'Git pull failed', res.exitCode === 0 ? 'success' : 'error');
    await refreshStatus();
  } finally {
    btn.disabled = false;
  }
});

document.getElementById('btn-verify-build').addEventListener('click', async (e) => {
  const btn = e.currentTarget;
  btn.disabled = true;
  try {
    const res = await api.verifyBuild();
    showToast(res.exitCode === 0 ? 'Astro build passed ✓' : 'Build failed', res.exitCode === 0 ? 'success' : 'error');
  } finally {
    btn.disabled = false;
  }
});

document.getElementById('btn-publish').addEventListener('click', async (e) => {
  const btn = e.currentTarget;
  btn.disabled = true;
  try {
    const res = await api.publish(inputCommitMsg.value);
    showToast(res.exitCode === 0 ? 'Published to GitHub ✓' : 'Publish failed', res.exitCode === 0 ? 'success' : 'error');
    await refreshStatus();
  } finally {
    btn.disabled = false;
  }
});

document.getElementById('btn-ai-commit').addEventListener('click', async (e) => {
  const btn = e.currentTarget;
  btn.disabled = true;
  try {
    const res = await api.aiCommitMsg();
    if (res.message) {
      inputCommitMsg.value = res.message;
      showToast('AI commit message ready ✓', 'success');
    }
  } catch (err) {
    showToast(err.message, 'error');
    appendLog(`[ERR] ${err.message}`);
  } finally {
    btn.disabled = false;
  }
});

// SSH
document.getElementById('btn-gen-ssh').addEventListener('click', async () => {
  try {
    const res = await api.generateSshKey(false);
    txtSshPub.value = res.pubKey;
    showToast(res.existed ? 'Loaded existing SSH key' : 'SSH key generated ✓', 'success');
    await refreshStatus();
  } catch (err) {
    showToast(err.message, 'error');
    appendLog(`[ERR] ${err.message}`);
  }
});

document.getElementById('btn-copy-ssh').addEventListener('click', async () => {
  if (!txtSshPub.value) {
    showToast('Generate SSH key first', 'error');
    return;
  }
  await api.copyText(txtSshPub.value);
  showToast('Public key copied to clipboard ✓', 'success');
  appendLog('[SSH] Public key copied! Paste it into GitHub -> SSH and GPG keys.');
});

document.getElementById('btn-gh-ssh-page').addEventListener('click', () => {
  api.openExternal('https://github.com/settings/ssh/new');
});

document.getElementById('btn-test-ssh').addEventListener('click', async () => {
  const res = await api.testSsh();
  showToast(res.output.includes('successfully authenticated') ? 'SSH authenticated ✓' : 'Check terminal for SSH result');
});

document.getElementById('btn-set-remote').addEventListener('click', async () => {
  try {
    const res = await api.setRemote(inputSshRemote.value);
    showToast(res.exitCode === 0 ? 'Origin switched to SSH ✓' : 'Failed to update remote', res.exitCode === 0 ? 'success' : 'error');
    await refreshStatus();
  } catch (err) {
    showToast(err.message, 'error');
    appendLog(`[ERR] ${err.message}`);
  }
});

// AI Agent
document.getElementById('btn-get-ai-key').addEventListener('click', () => {
  api.openExternal('https://aistudio.google.com/apikey');
});

document.getElementById('btn-save-ai-key').addEventListener('click', async () => {
  await api.saveGeminiKey(inputGeminiKey.value);
  inputGeminiKey.value = '';
  showToast('Gemini API key saved ✓', 'success');
  await refreshStatus();
});

document.getElementById('btn-ai-generate').addEventListener('click', async (e) => {
  const btn = e.currentTarget;
  btn.disabled = true;
  try {
    const res = await api.aiGenerateDraft({
      collection: selectCollection.value,
      slug: inputAiSlug.value,
      prompt: txtAiPrompt.value,
    });
    aiPreviewBox.textContent = res.preview;
    aiPreviewBox.classList.remove('hidden');
    showToast(`Draft saved: ${res.slug}.md ✓`, 'success');
    await refreshStatus();
  } catch (err) {
    showToast(err.message, 'error');
    appendLog(`[ERR] ${err.message}`);
  } finally {
    btn.disabled = false;
  }
});

document.getElementById('btn-go-cms').addEventListener('click', () => {
  switchTab('cms-embed');
});

document.getElementById('btn-clear-log').addEventListener('click', () => {
  terminalLog.textContent = '';
  terminalLastLine.textContent = '';
});

refreshStatus();
setInterval(refreshStatus, 4000);
