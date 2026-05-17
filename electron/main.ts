import { app, BrowserWindow, session } from "electron";
import path from "node:path";

const isDev = process.env.NODE_ENV === "development";

function escapeHtmlUnsafe(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

/** Shown when the Next.js/server URL fails (offline server, missing PHANTOM_APP_URL, etc.). */
function offlineBootstrapHtml(details: {
  attemptedUrl: string;
  errorCode: number;
  description: string;
}) {
  const u = escapeHtmlUnsafe(details.attemptedUrl);
  const d = escapeHtmlUnsafe(details.description);
  const c = escapeHtmlUnsafe(String(details.errorCode));
  return `<!DOCTYPE html>
<html lang="ru">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>PHANTOM OS — нет связи с backend</title>
  <style>
    body { margin: 0; min-height: 100vh; font-family: system-ui,Segoe UI,sans-serif;
      background: #030308; color: #e4e4e7; padding: 2rem; line-height: 1.55; }
    h1 { font-size: 1.1rem; letter-spacing: 0.12em; text-transform: uppercase; color: #71717a; margin: 0 0 0.75rem; }
    code { font-size: 0.92rem; background: #18181b; padding: 0.2em 0.45em; border-radius: 4px; color: #a1a1aa; }
    .box { max-width: 44rem; border: 1px solid #27272a; border-radius: 10px; padding: 1.25rem 1.35rem;
      background: #09090b; }
    p { margin: 0 0 0.85rem; color: #a1a1aa; font-size: 0.95rem; }
    pre { overflow: auto; font-size: 0.82rem; color: #fafafa; background: #09090b; padding: 0.75rem; border-radius: 6px;
      border: 1px solid #27272a; }
  </style>
</head>
<body>
  <div class="box">
    <h1>Phantom</h1>
    <p><strong>Клиент Electron запущен, но страница не загрузилась.</strong>
      Обычно это означает, что по адресу backend ничего не отвечает (например, не запущен Next.js).</p>
    <p>В production браузер грузит URL из переменной <code>PHANTOM_APP_URL</code> или, если она не задана, <code>http://127.0.0.1:3000</code>.</p>
    <p>Сборка приложения сама по себе <strong>не поднимает</strong> сервер Next.js/socket — перед запуском клиента нужен работающий backend (локально <code>npm run start</code> + ваш socket-процесс, либо URL продакшен-сервера в <code>PHANTOM_APP_URL</code>).</p>
    <p>Последняя попытка: <strong>${u}</strong></p>
    <pre>Electron error ${c}\n${d}</pre>
  </div>
</body>
</html>`;
}

function createWindow(): void {
  const win = new BrowserWindow({
    width: 1400,
    height: 880,
    minWidth: 960,
    minHeight: 640,
    backgroundColor: "#030308",
    title: "PHANTOM OS",
    autoHideMenuBar: true,
    titleBarStyle: process.platform === "darwin" ? "hiddenInset" : "default",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      allowRunningInsecureContent: false,
    },
  });

  win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));

  win.webContents.on("did-fail-load", (_e, code, description, validatedURL) => {
    if (
      validatedURL.startsWith("data:text/html") ||
      validatedURL === "chrome-error://chromewebdata/"
    ) {
      return;
    }
    if (isDev) {
      // eslint-disable-next-line no-console
      console.error("[phantom-electron] did-fail-load", { code, description, validatedURL });
      return;
    }
    const html = offlineBootstrapHtml({
      attemptedUrl: validatedURL,
      errorCode: code,
      description,
    });
    void win.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`).catch(() => undefined);
    // eslint-disable-next-line no-console
    console.error("[phantom-electron] did-fail-load", { code, description, validatedURL });
  });

  const devUrl = "http://127.0.0.1:3000";
  const prodUrl = process.env.PHANTOM_APP_URL ?? "http://127.0.0.1:3000";
  const target = isDev ? devUrl : prodUrl;

  void win.loadURL(target);

  if (isDev) {
    win.webContents.openDevTools({ mode: "detach" });
  }

  win.webContents.on("render-process-gone", (_e, details) => {
    if (!isDev) return;
    // eslint-disable-next-line no-console
    console.warn("[phantom-electron] render-process-gone", details);
  });
}

void app.whenReady().then(() => {
  session.defaultSession.setPermissionRequestHandler((_wc, permission, callback) => {
    if (permission === "media") {
      callback(true);
    } else {
      callback(false);
    }
  });

  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
