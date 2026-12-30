# Север — рабочее пространство отдела

Управление проектами и задачами: Next.js (Node.js), React, SQL-база PostgreSQL через Drizzle ORM, REST API. Интерфейс на русском языке.

## Запуск на своём компьютере (Windows 10/11)

1. Скачайте `sever-windows.zip` (кнопка «Скачать для ПК» в приложении).
2. Распакуйте: правый клик → «Извлечь всё».
3. Дважды щёлкните `START.bat`. Браузер откроется на http://127.0.0.1:3777.

Node.js и база данных уже внутри, интернет не нужен. Окно запуска не закрывайте, пока работаете.
Данные хранятся в папке `data` (для резервной копии остановите приложение и скопируйте её).

`index.html` из архива открывает уже запущенное приложение. Сервер из HTML-страницы запустить нельзя: браузер не имеет такого права.

Mac / Linux: установите Node.js 20.9+ и выполните `sh start.command`.

## Возможности

- Реестр работ: таблица с авто-полями «Не заполнено», «Контроль срока», «Открытых замечаний», фильтры по статусу и году, сортировка по приоритету и сроку.
- Проекты: создание, фото (звезда СЕВЕР по умолчанию), редактирование, статусы из справочника, избранное, архив, удаление, поиск и фильтры.
- Задачи: канбан с перетаскиванием, список, ответственные, сроки, приоритет, перенос между проектами, удаление.
- Карточка проекта: задачи, обсуждение, замечания, файлы до 5 МБ, блок реестра (этапы, испытания, результат), автоматический прогресс.
- Сводка: таблица направление × статус, счётчики пробелов в данных, просрочки, открытые замечания, приоритеты и что мешает.
- Замечания: список с состоянием «Открыто/Устранено» и датой устранения.
- Доработки: проверка, решение по ревизии, внесение в ревизию.
- Испытания: замеры с местом, двигателем, оборотами, тягой, выводом.
- Импорт реестра из Excel (.xlsx) и экспорт CSV.
- Календарь сроков проектов и задач.
- Эффективность: выполненные задачи по неделям и дням, по сотрудникам, просрочка, экспорт CSV / JSON.
- Сотрудники: добавление, редактирование, удаление.
- Шаблоны проектов, история действий, поиск по пространству (Ctrl / ⌘ + K).
- «Настройки → Данные → Очистить данные» убирает демо-данные.

Ограничение: входа по паролю и разграничения прав нет. Не открывайте приложение в интернет и общую сеть без добавления авторизации.

## База данных

Два режима с одной схемой (`src/db/schema.ts`):

| Режим | Когда | Где данные |
| --- | --- | --- |
| Встроенный PostgreSQL (PGlite) | `DATABASE_URL` не задан | папка `data` |
| Сервер PostgreSQL | задан `DATABASE_URL` | ваш сервер |

В версии для ПК внешний сервер задаётся файлом `settings.env` рядом с `START.bat`:
`DATABASE_URL=postgresql://user:password@host:5432/dbname`. Пустая база заполнится таблицами и демо-данными.

Таблицы: `projects` (с полями реестра: workNumber, year, direction, stage dates, tests, result, decision…), `tasks`, `members`, `comments`, `activities`, `documents`, `templates`, `remarks`, `improvements`, `test_runs`.

## REST API

Адрес в локальной версии: `http://127.0.0.1:3777`. Формат — JSON, кроме скачивания файлов.

| Метод | Путь | Назначение |
| --- | --- | --- |
| GET | `/api/health` | Проверка приложения и базы |
| GET | `/api/workspace` | Все данные (без содержимого файлов) |
| GET | `/api/projects?status=active&search=C750` | Список проектов с фильтрами |
| GET / PATCH / DELETE | `/api/projects/:id` | Проект |
| POST | `/api/projects` | Новый проект |
| GET | `/api/tasks?projectId=p1` | Задачи |
| POST | `/api/tasks` | Новая задача |
| PATCH / DELETE | `/api/tasks/:id` | Изменить или удалить задачу |
| POST | `/api/comments` | Комментарий |
| GET / POST | `/api/members` | Сотрудники |
| PATCH / DELETE | `/api/members/:id` | Изменить или удалить сотрудника |
| GET / POST | `/api/documents` | Список и загрузка (data URL) |
| GET | `/api/documents/:id?download=1` | Скачать файл |
| DELETE | `/api/documents/:id` | Удалить файл |
| GET / POST | `/api/remarks` | Замечания (`projectId`, `text`, `dueDate`, `resolvedDate`) |
| GET / POST | `/api/improvements` | Доработки |
| GET / POST | `/api/test-runs` | Замеры испытаний |
| GET | `/api/templates`, `/api/activities` | Шаблоны и история |
| POST | `/api/import` (multipart, файл .xlsx) | Импорт реестра из Excel |
| GET | `/api/export` | Экспорт реестра в CSV |
| POST | `/api/reset` с `{"confirm": true}` | Очистить рабочие данные |

Поля проекта: `title`, `description`, `category`, `factoryNumber`, `status` (`План`, `В работе`, `На паузе`, `Закрыта`, `Отменена`), `priority` (`Срочно`, `Обычная`, `Может подождать`), `dueDate` (`ГГГГ-ММ-ДД`), `memberIds`, `image` (data URL), и поля реестра: `workNumber`, `year`, `revision`, `direction`, `customer`, `blocker`, `missing`, `kbStart`/`kbEnd`, `assemblyStart`/`assemblyEnd`, `needTests`, `testsStart`/`testsEnd`, `result`, `decision`, `note`, `docFolder`, `task`.

Поля задачи: `title`, `projectId`, `description`, `assigneeId`, `status` (`todo`, `active`, `review`, `done`), `priority`, `dueDate`.

## Разработка

```
npm install
npm run dev        # http://localhost:3000, встроенная база в ./data
npm run build && npm run start
npm test           # тесты реестра (vitest)
npm run test:watch
```

Изменили схему: `npx drizzle-kit generate` (новая миграция в `drizzle/`; встроенная база обновится при запуске). Для сервера PostgreSQL используйте `npx drizzle-kit push` (адрес — в `drizzle.config.json`).

Сборка архива для ПК (на Linux; нужны `python3`, `curl`, `iconv`): `bash scripts/package-local.sh` → `public/downloads/sever-windows.zip`.
