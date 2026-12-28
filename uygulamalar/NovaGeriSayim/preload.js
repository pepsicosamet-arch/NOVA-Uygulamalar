const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("nova", {
  mode: ipcRenderer.sendSync("get-mode"),
  getSettings: () => ipcRenderer.sendSync("get-settings"),
  setSettings: (s) => ipcRenderer.send("set-settings", s),
  minimize: () => ipcRenderer.send("min"),
  close: () => ipcRenderer.send("close"),
  fullscreen: () => ipcRenderer.send("full"),
  open: (u) => ipcRenderer.send("open", u),
  toggleTop: () => ipcRenderer.invoke("top"),
  saverExit: () => ipcRenderer.send("saver-exit"),
  installSaver: (o) => ipcRenderer.invoke("install-saver", o),
  uninstallSaver: () => ipcRenderer.invoke("uninstall-saver"),
  lockNow: () => ipcRenderer.invoke("lock-now"),
  testSaver: () => ipcRenderer.invoke("test-saver")
});
