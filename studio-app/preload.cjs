const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('studio', {
  getStatus: () => ipcRenderer.invoke('studio:getStatus'),
  pickRepoFolder: () => ipcRenderer.invoke('studio:pickRepoFolder'),
  setZoom: (action) => ipcRenderer.invoke('studio:setZoom', action),
  startServer: () => ipcRenderer.invoke('studio:startServer'),
  stopServer: () => ipcRenderer.invoke('studio:stopServer'),
  verifyBuild: () => ipcRenderer.invoke('studio:verifyBuild'),
  pull: () => ipcRenderer.invoke('studio:pull'),
  publish: (message) => ipcRenderer.invoke('studio:publish', message),
  openFolder: (target) => ipcRenderer.invoke('studio:openFolder', target),
  generateSshKey: (forceOverwrite) => ipcRenderer.invoke('studio:generateSshKey', forceOverwrite),
  copyText: (text) => ipcRenderer.invoke('studio:copyText', text),
  testSsh: () => ipcRenderer.invoke('studio:testSsh'),
  setRemote: (url) => ipcRenderer.invoke('studio:setRemote', url),
  saveGeminiKey: (apiKey) => ipcRenderer.invoke('studio:saveGeminiKey', apiKey),
  aiCommitMsg: () => ipcRenderer.invoke('studio:aiCommitMsg'),
  aiGenerateDraft: (payload) => ipcRenderer.invoke('studio:aiGenerateDraft', payload),
  openExternal: (url) => ipcRenderer.invoke('studio:openExternal', url),
  openVsCode: () => ipcRenderer.invoke('studio:openVsCode'),
  onLog: (callback) => {
    const handler = (_event, line) => callback(line);
    ipcRenderer.on('studio:log', handler);
    return () => ipcRenderer.removeListener('studio:log', handler);
  },
  onZoomChanged: (callback) => {
    const handler = (_event, pct) => callback(pct);
    ipcRenderer.on('studio:zoomChanged', handler);
    return () => ipcRenderer.removeListener('studio:zoomChanged', handler);
  },
  onToggleFocus: (callback) => {
    const handler = () => callback();
    ipcRenderer.on('studio:toggleFocus', handler);
    return () => ipcRenderer.removeListener('studio:toggleFocus', handler);
  },
});
