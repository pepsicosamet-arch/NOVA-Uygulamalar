const { contextBridge, ipcRenderer, webUtils } = require('electron');
const dinleyen = {};
ipcRenderer.on('olay', (_e, ad, a) => (dinleyen[ad] || []).forEach(f => f(...a)));
contextBridge.exposeInMainWorld('nova', {
  cagir: (ad, ...a) => ipcRenderer.invoke('cagir', ad, a),
  dinle: (ad, f) => { (dinleyen[ad] = dinleyen[ad] || []).push(f); },
  yol: f => webUtils.getPathForFile(f),
});
