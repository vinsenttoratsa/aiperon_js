// main.js (ГЛАВНЫЙ ПРОЦЕСС ELECTRON)
const { app, BrowserWindow, screen } = require('electron');
const path = require('path');

let mainWindow = null;

function createWindow() {
  const { width, height } = screen.getPrimaryDisplay().workAreaSize;
  // Вычисляем размер окна: 60% от ширины экрана, высота - как есть
  const winWidth = Math.round(width * 0.6);
  const winHeight = height;

  mainWindow = new BrowserWindow({
    width: winWidth,
    height: winHeight,
    // Убираем resizable, чтобы пользователь не мог изменить размер
    resizable: false,
    // ВСЕГДА устанавливаем transparent: true для прозрачности (если нужно в будущем)
    transparent: true,
    frame: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
    }
  });

  // Центрируем окно по горизонтали
  const x = Math.round((width - winWidth) / 2);
  const y = 0; // сверху
  mainWindow.setPosition(x, y);

  mainWindow.loadFile('index.html');

  // Устанавливаем уровень "всегда наверху"
  mainWindow.setAlwaysOnTop(true, 'screen-saver');
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});