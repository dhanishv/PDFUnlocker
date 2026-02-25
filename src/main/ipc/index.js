const { registerPdfHandlers } = require('./pdfhandler')

function registerAllHandlers() {
  registerPdfHandlers()
}

module.exports = { registerAllHandlers }