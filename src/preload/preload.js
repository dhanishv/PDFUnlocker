const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('pdfAPI', {
  // Open file picker, returns array of file paths
  selectFiles: () => ipcRenderer.invoke('pdf:select'),

  // Pick an output directory
  selectOutputDir: () => ipcRenderer.invoke('pdf:selectOutputDir'),

  // Check if a single PDF is encrypted
  checkEncrypted: (filePath) => ipcRenderer.invoke('pdf:checkEncrypted', filePath),

  // Unlock a single PDF
  unlock: (inputPath, password, outputDir) =>
    ipcRenderer.invoke('pdf:unlock', { inputPath, password, outputDir }),

  // Unlock multiple PDFs with same password
  unlockBatch: (inputPaths, password, outputDir) =>
    ipcRenderer.invoke('pdf:unlockBatch', { inputPaths, password, outputDir }),

  checkQpdf: () => ipcRenderer.invoke('pdf:checkQpdf'),
})