"use strict";
// Запуск «Севера» на компьютере: локальный веб-сервер и встроенная база PostgreSQL.
const fs = require("node:fs");
const http = require("node:http");
const net = require("node:net");
const path = require("node:path");
const { spawn } = require("node:child_process");

const root = __dirname;
const appDir = path.join(root, "app");
const dataDir = path.join(root, "data");
const FIRST_PORT = 3777;
const PORT_COUNT = 10;
const LOCK_PORT = 47113;

const say = (text = "") => console.log(text ? `  ${text}` : "");
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
let appUrl = "";

function fail(message) {
  console.error(`\n  ОШИБКА: ${message}\n`);
  process.exit(1);
}

function listen(server, port) {
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, "127.0.0.1", () => {
      server.removeListener("error", reject);
      resolve();
    });
  });
}

/** Базу нельзя открывать дважды: повторный запуск только открывает браузер. */
async function acquireLock() {
  const lock = net.createServer(socket => {
    socket.on("error", () => {});
    socket.end(`SEVER ${appUrl}`);
  });
  try {
    await listen(lock, LOCK_PORT);
    return true;
  } catch (error) {
    if (error.code !== "EADDRINUSE") throw error;
    return false;
  }
}

/** Возвращает адрес уже запущенной копии ("" — ещё запускается, null — это не Север). */
function askRunningCopy() {
  return new Promise(resolve => {
    let text = "";
    const socket = net.connect(LOCK_PORT, "127.0.0.1");
    socket.setTimeout(2000, () => socket.destroy());
    socket.on("data", chunk => (text += chunk));
    socket.on("error", () => {});
    socket.on("close", () => resolve(text.startsWith("SEVER") ? text.slice(5).trim() : null));
  });
}

async function findFreePort() {
  for (let port = FIRST_PORT; port < FIRST_PORT + PORT_COUNT; port++) {
    const probe = net.createServer();
    try {
      await listen(probe, port);
      await new Promise(resolve => probe.close(resolve));
      return port;
    } catch (error) {
      if (error.code !== "EADDRINUSE" && error.code !== "EACCES") throw error;
    }
  }
  fail(`Порты ${FIRST_PORT}–${FIRST_PORT + PORT_COUNT - 1} заняты. Перезагрузите компьютер и попробуйте снова.`);
}

function openBrowser(url) {
  if (process.env.SEVER_NO_BROWSER) return;
  const [command, args] = process.platform === "win32" ? ["cmd", ["/c", "start", "", url]]
    : process.platform === "darwin" ? ["open", [url]]
    : ["xdg-open", [url]];
  const child = spawn(command, args, { stdio: "ignore", detached: true });
  child.on("error", () => say(`Откройте в браузере вручную: ${url}`));
  child.unref();
}

/** Необязательный файл settings.env: DATABASE_URL для своего сервера PostgreSQL. */
function externalDatabaseUrl() {
  const file = path.join(root, "settings.env");
  if (!fs.existsSync(file)) return "";
  const match = fs.readFileSync(file, "utf8").match(/^\uFEFF?\s*DATABASE_URL\s*=\s*(.+?)\s*$/m);
  return match ? match[1].replace(/^["']|["']$/g, "") : "";
}

/** true, если сервер ответил 200. (http вместо fetch: работает во всех окружениях.) */
function responds(url) {
  return new Promise(resolve => {
    const request = http.get(url, response => {
      response.resume();
      resolve(response.statusCode === 200);
    });
    request.setTimeout(60000, () => request.destroy());
    request.on("error", () => resolve(false));
  });
}

async function waitFor(url, seconds) {
  const deadline = Date.now() + seconds * 1000;
  while (Date.now() < deadline) {
    if (await responds(url)) return;
    await sleep(500);
  }
  fail("Не удалось открыть базу данных. Сообщения об ошибке — выше. Папку data не удаляйте: в ней ваши данные.");
}

let stopping = false;
async function stop() {
  if (stopping) return;
  stopping = true;
  say("Сохраняю данные и выключаюсь...");
  try {
    await globalThis.__severDb?.close();
  } catch (error) {
    console.error(error);
  }
  process.exit(0);
}

async function main() {
  const [major, minor] = process.versions.node.split(".").map(Number);
  if (major < 20 || (major === 20 && minor < 9)) fail(`Нужна Node.js 20.9 или новее (сейчас ${process.versions.node}). Скачайте с https://nodejs.org`);
  if (!fs.existsSync(path.join(appDir, "server.js"))) fail("Не найдена папка app. Распакуйте архив целиком.");

  say();
  say("СЕВЕР запускается. Первый запуск может занять до минуты...");
  if (!(await acquireLock())) {
    for (let attempt = 0; attempt < 60; attempt++) {
      const running = await askRunningCopy();
      if (running === null) break;
      if (running) {
        say(`Приложение уже запущено: ${running}`);
        openBrowser(running);
        await sleep(3000);
        return process.exit(0);
      }
      await sleep(1000);
    }
  }

  const port = await findFreePort();
  appUrl = `http://127.0.0.1:${port}`;
  const databaseUrl = externalDatabaseUrl();
  delete process.env.DATABASE_URL;
  if (databaseUrl) process.env.DATABASE_URL = databaseUrl;
  Object.assign(process.env, {
    SEVER_DATA_DIR: path.join(dataDir, "db"),
    NODE_ENV: "production",
    HOSTNAME: "127.0.0.1",
    PORT: String(port),
    NEXT_TELEMETRY_DISABLED: "1",
    NEXT_MANUAL_SIG_HANDLE: "true",
  });
  for (const signal of ["SIGINT", "SIGTERM", "SIGHUP", "SIGBREAK"]) process.on(signal, () => void stop());

  require(path.join(appDir, "server.js"));
  await waitFor(`${appUrl}/api/health`, 90);
  await waitFor(`${appUrl}/api/projects`, 90); // создаёт таблицы и демо-данные
  process.title = "Север - не закрывайте это окно"; // Next.js переименовывает окно

  say();
  say("============================================================");
  say(" СЕВЕР запущен");
  say(` Адрес в браузере:  ${appUrl}`);
  say(` База данных:       ${databaseUrl ? "сервер PostgreSQL из settings.env" : dataDir}`);
  say(" Чтобы остановить — закройте это окно.");
  say("============================================================");
  openBrowser(appUrl);
}

main().catch(error => {
  console.error(error);
  fail("Не удалось запустить приложение.");
});
