const { app, BrowserWindow, dialog } = require('electron')
const path = require('node:path')

let mainWindow = null

// 메인 프로그램 창 생성
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1600,
    height: 900,
    minWidth: 800,
    minHeight: 600,

    title: '모여봐요 강청의 숲',
    backgroundColor: '#202d1d',

    show: false,
    autoHideMenuBar: true,
    resizable: true,
    fullscreenable: true,

    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      webSecurity: true,
      autoplayPolicy: 'no-user-gesture-required',
    },
  })

  // 외부 페이지 및 새 창 열기 방지
  mainWindow.webContents.setWindowOpenHandler(() => ({
    action: 'deny',
  }))

  mainWindow.webContents.on('will-navigate', (event) => {
    event.preventDefault()
  })

  // 화면 로딩 완료 후 프로그램 표시
  mainWindow.once('ready-to-show', () => {
    mainWindow.maximize()
    mainWindow.show()
  })

  // 렌더러 비정상 종료 감지
  mainWindow.webContents.on(
    'render-process-gone',
    (_event, details) => {
      console.error('Renderer process error:', details)

      dialog.showErrorBox(
        '프로그램 실행 오류',
        `화면 프로세스가 종료되었습니다.\n원인: ${details.reason}`
      )
    }
  )

  // 빌드된 React 화면 경로
  const indexPath = path.join(
    app.getAppPath(),
    'dist',
    'index.html'
  )

  // React 화면 불러오기
  mainWindow.loadFile(indexPath).catch((error) => {
    console.error('Application load error:', error)

    dialog.showErrorBox(
      '프로그램 로딩 오류',
      `게임 화면을 불러오지 못했습니다.\n\n${error.message}`
    )
  })

  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

// Electron 초기화
app.whenReady().then(() => {
  createWindow()

  // macOS에서 Dock 아이콘 클릭 시 창 다시 열기
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
}).catch((error) => {
  console.error('Electron startup error:', error)

  dialog.showErrorBox(
    '프로그램 초기화 오류',
    error.message
  )
})

// 모든 창이 닫혔을 때 운영체제별 처리
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})