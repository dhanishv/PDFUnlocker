const { ipcMain, dialog } = require('electron')
const path = require('path')

function getService() {
  return require('../services/pdfservice')
}

function registerPdfHandlers() {
  const channels = [
    'pdf:select', 'pdf:checkEncrypted', 'pdf:selectOutputDir',
    'pdf:unlock', 'pdf:unlockBatch', 'pdf:checkQpdf'
  ]
  channels.forEach(ch => ipcMain.removeHandler(ch))

  ipcMain.handle('pdf:checkQpdf', async () => {
    return getService().checkQpdfInstalled()
  })

  ipcMain.handle('pdf:select', async () => {
    const { canceled, filePaths } = await dialog.showOpenDialog({
      title: 'Select Password-Protected PDF(s)',
      filters: [{ name: 'PDF Files', extensions: ['pdf'] }],
      properties: ['openFile', 'multiSelections']
    })
    if (canceled || !filePaths.length) return []
    return filePaths
  })

  ipcMain.handle('pdf:checkEncrypted', async (event, filePath) => {
    return getService().checkIfEncrypted(filePath)
  })

  ipcMain.handle('pdf:selectOutputDir', async () => {
    const { canceled, filePaths } = await dialog.showOpenDialog({
      title: 'Select Output Folder',
      properties: ['openDirectory']
    })
    if (canceled || !filePaths.length) return null
    return filePaths[0]
  })

  ipcMain.handle('pdf:unlock', async (event, { inputPath, password, outputDir }) => {
    const name = path.basename(inputPath, '.pdf')
    const outputPath = path.join(outputDir, `${name}_unlocked.pdf`)
    return getService().unlockPdf(inputPath, password, outputPath)
  })

  ipcMain.handle('pdf:unlockBatch', async (event, { inputPaths, password, outputDir }) => {
    const svc = getService()
    const results = []
    for (const inputPath of inputPaths) {
      const name = path.basename(inputPath, '.pdf')
      const outputPath = path.join(outputDir, `${name}_unlocked.pdf`)
      const result = await svc.unlockPdf(inputPath, password, outputPath)
      results.push({ inputPath, fileName: path.basename(inputPath), ...result })
    }
    return results
  })
}

module.exports = { registerPdfHandlers }