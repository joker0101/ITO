#!/bin/sh
# Запуск на Mac / Linux. Нужна установленная Node.js 20.9 или новее.
cd "$(dirname "$0")" || exit 1
if ! command -v node >/dev/null 2>&1; then
  echo "Установите Node.js 22 с https://nodejs.org и запустите снова."
  exit 1
fi
exec node launcher.js
