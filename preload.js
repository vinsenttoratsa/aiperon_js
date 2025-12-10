// preload.js
const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  // Можно добавить API для рендер-процесса, если понадобится
});