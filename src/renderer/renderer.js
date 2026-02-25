const state = {
  files: [],
  outputDir: null,
  qpdfInstalled: false
}

const dropZone = document.getElementById('dropZone')
const fileList = document.getElementById('fileList')
const fileCount = document.getElementById('fileCount')
const outputDirBtn = document.getElementById('outputDirBtn')
const outputDirLabel = document.getElementById('outputDirLabel')
const passwordInput = document.getElementById('passwordInput')
const togglePassword = document.getElementById('togglePassword')
const unlockBtn = document.getElementById('unlockBtn')
const clearBtn = document.getElementById('clearBtn')
const progressWrap = document.getElementById('progressWrap')
const progressBar = document.getElementById('progressBar')
const progressText = document.getElementById('progressText')
const resultsSummary = document.getElementById('resultsSummary')
const qpdfBanner = document.getElementById('qpdfBanner')
const qpdfVersion = document.getElementById('qpdfVersion')

// qpdf check on startup
async function checkQpdf() {
  const result = await window.pdfAPI.checkQpdf()
  if (result.installed) {
    qpdfBanner.style.display = 'none'
    state.qpdfInstalled = true
    qpdfVersion.textContent = result.version
    document.getElementById('qpdfStatus').style.display = 'flex'
  } else {
    qpdfBanner.style.display = 'block'
    state.qpdfInstalled = false
  }
  updateUnlockBtn()
}

// File handling
dropZone.addEventListener('click', async () => {
  const paths = await window.pdfAPI.selectFiles()
  addFiles(paths)
})

dropZone.addEventListener('dragover', (e) => {
  e.preventDefault()
  dropZone.classList.add('drag-over')
})

dropZone.addEventListener('dragleave', () => dropZone.classList.remove('drag-over'))

dropZone.addEventListener('drop', (e) => {
  e.preventDefault()
  dropZone.classList.remove('drag-over')
  const paths = Array.from(e.dataTransfer.files)
    .filter(f => f.name.endsWith('.pdf'))
    .map(f => f.path)
  addFiles(paths)
})

function addFiles(paths) {
  for (const p of paths) {
    if (!state.files.find(f => f.path === p)) {
      state.files.push({ path: p, name: p.split(/[\\/]/).pop(), status: 'pending' })
    }
  }
  renderFileList()
  updateUnlockBtn()
}

function removeFile(filePath) {
  state.files = state.files.filter(f => f.path !== filePath)
  renderFileList()
  updateUnlockBtn()
}

function renderFileList() {
  fileCount.textContent = state.files.length
    ? `${state.files.length} file${state.files.length > 1 ? 's' : ''} selected`
    : ''

  if (!state.files.length) { fileList.innerHTML = ''; return }

  fileList.innerHTML = state.files.map(f => `
    <div class="file-item file-item--${f.status}">
      <span class="file-icon">${fileIcon(f.status)}</span>
      <span class="file-name" title="${f.path}">${f.name}</span>
      <span class="file-msg">${f.message || statusLabel(f.status)}</span>
      ${f.status === 'pending' ? `<button class="remove-btn" data-path="${f.path}">✕</button>` : ''}
    </div>
  `).join('')

  fileList.querySelectorAll('.remove-btn').forEach(btn => {
    btn.addEventListener('click', () => removeFile(btn.dataset.path))
  })
}

function fileIcon(status) {
  return { pending: '📄', success: '✅', error: '❌', 'not-encrypted': '🔓' }[status] || '📄'
}

function statusLabel(status) {
  return { pending: 'Ready', success: 'Unlocked', error: 'Failed', 'not-encrypted': 'Not encrypted' }[status] || ''
}

// Output dir
outputDirBtn.addEventListener('click', async () => {
  const dir = await window.pdfAPI.selectOutputDir()
  if (dir) {
    state.outputDir = dir
    outputDirLabel.textContent = dir
    outputDirLabel.title = dir
    outputDirLabel.classList.add('has-dir')
    updateUnlockBtn()
  }
})

// Password toggle 
togglePassword.addEventListener('click', () => {
  const isText = passwordInput.type === 'text'
  passwordInput.type = isText ? 'password' : 'text'
  togglePassword.textContent = isText ? '👁' : '🙈'
})

// Clear
clearBtn.addEventListener('click', () => {
  state.files = []
  state.outputDir = null
  passwordInput.value = ''
  outputDirLabel.textContent = 'No folder selected'
  outputDirLabel.classList.remove('has-dir')
  progressWrap.style.display = 'none'
  resultsSummary.style.display = 'none'
  renderFileList()
  updateUnlockBtn()
})

// Unlock
function updateUnlockBtn() {
  const hasPendingFiles = state.files.some(f => f.status === 'pending')
  unlockBtn.disabled = !hasPendingFiles || !state.outputDir || !state.qpdfInstalled
}

unlockBtn.addEventListener('click', async () => {
  const password = passwordInput.value
  if (!password) {
    passwordInput.focus()
    passwordInput.classList.add('shake')
    setTimeout(() => passwordInput.classList.remove('shake'), 500)
    return
  }

  const pendingFiles = state.files.filter(f => f.status === 'pending')
  const total = pendingFiles.length

  progressWrap.style.display = 'block'
  resultsSummary.style.display = 'none'
  unlockBtn.disabled = true
  clearBtn.disabled = true

  let done = 0, succeeded = 0, failed = 0

  for (const file of pendingFiles) {
    progressText.textContent = `Processing ${file.name}…`

    const result = await window.pdfAPI.unlock(file.path, password, state.outputDir)
    const fileState = state.files.find(f => f.path === file.path)

    if (result.success) {
      fileState.status = 'success'
      fileState.message = `→ ${result.outputPath.split(/[\\/]/).pop()}`
      succeeded++
    } else if (result.error && result.error.includes('not password protected')) {
      fileState.status = 'not-encrypted'
      fileState.message = 'Not encrypted'
      failed++
    } else {
      fileState.status = 'error'
      fileState.message = result.error || 'Unknown error'
      failed++
    }

    done++
    progressBar.style.width = `${(done / total) * 100}%`
    renderFileList()
  }

  progressText.textContent = `Done — ${succeeded} unlocked, ${failed} failed.`
  clearBtn.disabled = false

  resultsSummary.style.display = 'block'
  resultsSummary.className = `summary summary--${failed === 0 ? 'success' : succeeded === 0 ? 'error' : 'mixed'
    }`
  resultsSummary.textContent = failed === 0
    ? `✅ All ${succeeded} PDF${succeeded > 1 ? 's' : ''} unlocked successfully!`
    : succeeded === 0
      ? `❌ All ${failed} file${failed > 1 ? 's' : ''} failed. Check the password and try again.`
      : `⚠️ ${succeeded} succeeded, ${failed} failed.`
})

// Init
renderFileList()
updateUnlockBtn()
checkQpdf()