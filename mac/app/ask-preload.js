const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("ask", { get: () => ipcRenderer.sendSync("cp-ask", { get: true }), done: value => ipcRenderer.sendSync("cp-ask", { value }) });
