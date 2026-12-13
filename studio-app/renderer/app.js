const api = window.studio;

const repoPill = document.getElementById('repo-pill');
const serverBadge = document.getElementById('server-badge');
const platformLabel = document.getElementById('platform-label');
const gitRemoteLabel = document.getElementById('git-remote-label');
const gitStatusBox = document.getElementById('git-status-box');
const inputCommitMsg = document.getElementById('input-commit-msg');

const cmsOfflineState = document.getElementById('cms-offline-state');
const cmsIframe = document.getElementById('cms-iframe');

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

function appendLog(line) {
  terminalLog.textContent += `${line}\n`;
  terminalLog.scrollTop = terminalLog.scrollHeight;
}

api.onLog((line) => appendLog(line));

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

    serverBadge.textContent = st.serverRunning ? '● RUNNING :4321' : '○ STOPPED';
    serverBadge.className = `status-pill ${st.serverRunning ? 'running' : 'stopped'}`;

    if (st.serverRunning) {
      cmsOfflineState.classList.add('hidden');
      cmsIframe.classList.remove('hidden');
      if (!cmsIframe.src || cmsIframe.src === 'about:blank') {
        cmsIframe.src = 'http://localhost:4321/keystatic';
      }
    } else {
      cmsOfflineState.classList.remove('hidden');
      cmsIframe.classList.add('hidden');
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
    if (!res.canceled) await refreshStatus();
  } catch (err) {
    appendLog(`[ERR] ${err.message}`);
  }
});

document.getElementById('btn-start-server').addEventListener('click', async () => {
  await api.startServer();
  setTimeout(refreshStatus, 1800);
});

document.getElementById('btn-start-from-cms').addEventListener('click', async () => {
  await api.startServer();
  setTimeout(refreshStatus, 2200);
});

document.getElementById('btn-stop-server').addEventListener('click', async () => {
  await api.stopServer();
  cmsIframe.src = 'about:blank';
  await refreshStatus();
});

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

document.getElementById('btn-refresh-git').addEventListener('click', refreshStatus);

document.getElementById('btn-verify-build').addEventListener('click', async (e) => {
  const btn = e.currentTarget;
  btn.disabled = true;
  try {
    await api.verifyBuild();
  } finally {
    btn.disabled = false;
  }
});

document.getElementById('btn-publish').addEventListener('click', async (e) => {
  const btn = e.currentTarget;
  btn.disabled = true;
  try {
    await api.publish(inputCommitMsg.value);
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
    if (res.message) inputCommitMsg.value = res.message;
  } catch (err) {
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
    if (res.existed) {
      appendLog('[SSH] Existing portfolio SSH key loaded.');
    }
    await refreshStatus();
  } catch (err) {
    appendLog(`[ERR] ${err.message}`);
  }
});

document.getElementById('btn-copy-ssh').addEventListener('click', async () => {
  if (!txtSshPub.value) {
    appendLog('[SSH] Generate key first.');
    return;
  }
  await api.copyText(txtSshPub.value);
  appendLog('[SSH] Public key copied! Paste it into GitHub -> SSH and GPG keys.');
});

document.getElementById('btn-gh-ssh-page').addEventListener('click', () => {
  api.openExternal('https://github.com/settings/ssh/new');
});

document.getElementById('btn-test-ssh').addEventListener('click', () => {
  api.testSsh();
});

document.getElementById('btn-set-remote').addEventListener('click', async () => {
  try {
    await api.setRemote(inputSshRemote.value);
    await refreshStatus();
  } catch (err) {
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
    await refreshStatus();
  } catch (err) {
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
});

refreshStatus();
setInterval(refreshStatus, 4000);
