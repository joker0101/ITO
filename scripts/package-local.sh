#!/usr/bin/env bash
# Собирает архив для запуска на ПК: public/downloads/sever-windows.zip
set -euo pipefail
cd "$(dirname "$0")/.."

NODE_VERSION=v22.23.4
NODE_DIST="node-$NODE_VERSION-win-x64"
CACHE=${NODE_CACHE:-/tmp/node-win}
WORK=$(mktemp -d)
STAGE="$WORK/Sever"

# 1. Node.js для Windows. Если NODE_EXE_OVERRIDE задана (файл node.exe),
#    используется она; иначе — скачка с официального сайта + проверка контрольной суммы.
mkdir -p "$CACHE"
if [ -n "${NODE_EXE_OVERRIDE:-}" ] && [ -f "$NODE_EXE_OVERRIDE" ]; then
  cp "$NODE_EXE_OVERRIDE" "$CACHE/node.exe"
  [ -f "$NODE_EXE_OVERRIDE.license" ] && cp "$NODE_EXE_OVERRIDE.license" "$CACHE/node-LICENSE"
else
  [ -f "$CACHE/$NODE_DIST.zip" ] || curl -fsSL -o "$CACHE/$NODE_DIST.zip" "https://nodejs.org/dist/$NODE_VERSION/$NODE_DIST.zip"
  curl -fsSL -o "$CACHE/SHASUMS256.txt" "https://nodejs.org/dist/$NODE_VERSION/SHASUMS256.txt"
  (cd "$CACHE" && grep " $NODE_DIST.zip\$" SHASUMS256.txt | sha256sum -c -)
fi

# 2. Автономная сборка приложения
rm -rf public/downloads .next
SEVER_PACKAGE=1 DATABASE_URL= npx next build --webpack

# 3. Папка программы
mkdir -p "$STAGE/app/.next" "$STAGE/runtime" "$STAGE/source"
cp -RL .next/standalone/. "$STAGE/app/"
rm -rf "$STAGE"/app/.env* "$STAGE/app/data" "$STAGE/app/public" "$STAGE/app/drizzle"
cp -R .next/static "$STAGE/app/.next/static"
cp -R public "$STAGE/app/public"
cp -R drizzle "$STAGE/app/drizzle"
# Обработка картинок (sharp) не используется: это Linux-бинарники, на Windows они бесполезны.
rm -rf "$STAGE/app/node_modules/@img" "$STAGE/app/node_modules/sharp" "$STAGE/app/node_modules/@emnapi"
if find "$STAGE/app" \( -name '*.node' -o -name '*.so' -o -name '*.so.*' \) | grep .; then
  echo "В сборке остались платформенные бинарные файлы" >&2
  exit 1
fi

if [ -f "$CACHE/node.exe" ]; then
  cp "$CACHE/node.exe" "$STAGE/runtime/node.exe"
  [ -f "$CACHE/node-LICENSE" ] && cp "$CACHE/node-LICENSE" "$STAGE/runtime/LICENSE"
else
python3 - "$CACHE/$NODE_DIST.zip" "$NODE_DIST" "$STAGE/runtime" <<'PY'
import sys, zipfile
archive, folder, target = sys.argv[1:]
with zipfile.ZipFile(archive) as z:
    for name in ("node.exe", "LICENSE"):
        with open(f"{target}/{name}", "wb") as out:
            out.write(z.read(f"{folder}/{name}"))
PY
fi

# Файлы запуска (для Windows - переводы строк CRLF)
cp local/launcher.js local/index.html local/start.command "$STAGE/"
chmod +x "$STAGE/start.command"
# CP866 - родная кодировка русской консоли Windows
iconv -f UTF-8 -t CP866 local/START.bat | sed 's/\r$//; s/$/\r/' > "$STAGE/START.bat"
{ printf '\xEF\xBB\xBF'; sed 's/\r$//; s/$/\r/' local/INSTRUCTION.txt; } > "$STAGE/ИНСТРУКЦИЯ.txt"

# Исходный код
tar --exclude=public/downloads -cf - src public drizzle local scripts package.json package-lock.json tsconfig.json next.config.ts postcss.config.mjs eslint.config.mjs drizzle.config.json next-env.d.ts README.md | tar -xf - -C "$STAGE/source"
printf '# Пусто — встроенная база. Или postgresql://user:password@host:5432/db\nDATABASE_URL=\n' > "$STAGE/source/.env.example"

# 4. ZIP (имена файлов в UTF-8)
mkdir -p public/downloads
python3 - "$WORK" public/downloads/sever-windows.zip <<'PY'
import os, sys, zipfile
source, target = sys.argv[1:]
with zipfile.ZipFile(target, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
    for folder, dirs, files in os.walk(source):
        dirs.sort()
        for name in sorted(files):
            full = os.path.join(folder, name)
            z.write(full, os.path.relpath(full, source))
PY
rm -rf "$WORK"
ls -lh public/downloads/sever-windows.zip
