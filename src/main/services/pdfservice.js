const { execFile } = require('child_process')
const fs = require('fs')
const path = require('path')
const util = require('util')

const execFileAsync = util.promisify(execFile)

/**
 * Removes the password from an encrypted PDF using qpdf.
 */
async function unlockPdf(inputPath, password, outputPath) {
  if (!fs.existsSync(inputPath)) {
    return { success: false, error: 'Input file not found.' }
  }

  if (!outputPath) {
    const dir = path.dirname(inputPath)
    const name = path.basename(inputPath, '.pdf')
    outputPath = path.join(dir, `${name}_unlocked.pdf`)
  }

  try {
    await execFileAsync('qpdf', [
      `--password=${password}`,
      '--decrypt',
      inputPath,
      outputPath
    ])

    return { success: true, outputPath }
  } catch (e) {
    const stderr = (e.stderr || e.message || '').toLowerCase()

    if (stderr.includes('invalid password') || stderr.includes('password')) {
      return { success: false, error: 'Incorrect password. Please try again.' }
    }
    if (stderr.includes('not encrypted')) {
      return { success: false, error: 'This PDF is not password protected.' }
    }
    if (e.code === 'ENOENT') {
      return { success: false, error: 'qpdf is not installed. See instructions below.' }
    }

    return { success: false, error: `Failed to unlock PDF: ${e.stderr || e.message}` }
  }
}

/**
 * Checks if a PDF is encrypted without needing the password.
 */
async function checkIfEncrypted(filePath) {
  if (!fs.existsSync(filePath)) {
    return { isEncrypted: false, error: 'File not found.' }
  }

  try {
    const { stdout } = await execFileAsync('qpdf', ['--show-encryption', filePath])
    const isEncrypted = !stdout.toLowerCase().includes('file is not encrypted')
    return { isEncrypted }
  } catch (e) {
    const stderr = (e.stderr || '').toLowerCase()
    if (stderr.includes('password') || stderr.includes('encrypted')) {
      return { isEncrypted: true }
    }
    return { isEncrypted: false, error: e.message }
  }
}

/**
 * Checks if qpdf is installed and accessible on PATH.
 */
async function checkQpdfInstalled() {
  try {
    const { stdout } = await execFileAsync('qpdf', ['--version'])
    const version = stdout.trim().split('\n')[0]
    return { installed: true, version }
  } catch (e) {
    return { installed: false }
  }
}

module.exports = { unlockPdf, checkIfEncrypted, checkQpdfInstalled }