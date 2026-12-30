// Импорт и экспорт реестра из Excel (ТЗ, раздел 7).
// Минимальный парсер XLSX (zip + XML) на стандартной библиотеке Node —
// зависимости не нужны. Экспорт — CSV с BOM, который открывается в Excel.

type Sheet = { name: string; rows: (string | number)[][] };

// ---------- распаковка zip ----------
function unzip(buffer: Buffer): Map<string, Buffer> {
  const files = new Map<string, Buffer>();
  // Зонтиковый центр: ищем локальные заголовки ZIP (PK\x03\x04).
  let pos = 0;
  while (true) {
    const sig = buffer.indexOf(Buffer.from([0x50, 0x4b, 0x03, 0x04]), pos);
    if (sig < 0) break;
    const method = buffer.readUInt16LE(sig + 8);
    const compressedSize = buffer.readUInt32LE(sig + 18);
    const nameLen = buffer.readUInt16LE(sig + 26);
    const extraLen = buffer.readUInt16LE(sig + 28);
    const name = buffer.subarray(sig + 30, sig + 30 + nameLen).toString("utf8");
    const dataStart = sig + 30 + nameLen + extraLen;
    const data = buffer.subarray(dataStart, dataStart + compressedSize);
    const inflated = method === 8 ? require("node:zlib").inflateRawSync(data) : data;
    files.set(name, inflated);
    pos = dataStart + compressedSize;
  }
  return files;
}

function colToIndex(col: string): number {
  let n = 0;
  for (const ch of col) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
}

function decodeXml(text: string): string {
  return text
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&");
}

export async function parseXlsx(buffer: Buffer): Promise<Sheet[]> {
  const files = unzip(buffer);
  const shared: string[] = [];
  const sharedXml = files.get("xl/sharedStrings.xml");
  if (sharedXml) {
    const siRe = /<si>([\s\S]*?)<\/si>/g;
    let m: RegExpExecArray | null;
    while ((m = siRe.exec(sharedXml.toString("utf8")))) {
      const parts = [...m[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)];
      shared.push(decodeXml(parts.map(p => p[1]).join("")));
    }
  }
  const sheets: Sheet[] = [];
  const workbookXml = files.get("xl/workbook.xml")?.toString("utf8") ?? "";
  const relsXml = files.get("xl/_rels/workbook.xml.rels")?.toString("utf8") ?? "";
  const rels = new Map<string, string>();
  for (const m of relsXml.matchAll(/<Relationship\b[^>]*\/>/g)) {
    const tag = m[0];
    const id = /Id="([^"]+)"/.exec(tag)?.[1];
    const target = /Target="([^"]+)"/.exec(tag)?.[1];
    if (id && target) rels.set(id, target);
  }
  const nameRe = /<sheet[^>]*name="([^"]+)"[^>]*r:id="([^"]+)"/g;
  for (const m of workbookXml.matchAll(nameRe)) {
    const target = rels.get(m[2]);
    if (!target) continue;
    const path = target.startsWith("/") ? target.slice(1) : `xl/${target}`;
    const xml = files.get(path)?.toString("utf8");
    if (!xml) continue;
    const rows = parseRows(xml, shared);
    sheets.push({ name: decodeXml(m[1]), rows });
  }
  return sheets;
}

function parseRows(xml: string, shared: string[]): (string | number)[][] {
  const rows: (string | number)[][] = [];
  const rowRe = /<row[^>]*>([\s\S]*?)<\/row>/g;
  let rowMatch: RegExpExecArray | null;
  while ((rowMatch = rowRe.exec(xml))) {
    const cells: (string | number)[] = [];
    // Нежадный [^>]*?, чтобы self-closing <c ... /> не поглощал следующие cells.
    const cellRe = /<c([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g;
    let cellMatch: RegExpExecArray | null;
    while ((cellMatch = cellRe.exec(rowMatch[1]))) {
      const attrs = cellMatch[1] || "";
      const refMatch = /r="([A-Z]+)\d+"/.exec(attrs);
      const col = refMatch ? refMatch[1] : "";
      const typeMatch = /t="([^"]+)"/.exec(attrs);
      const content = cellMatch[2] || "";
      let value: string | number = "";
      if (typeMatch?.[1] === "inlineStr") {
        value = decodeXml([...content.matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map(m => m[1]).join(""));
      } else {
        const v = /<v>([\s\S]*?)<\/v>/.exec(content)?.[1];
        if (v !== undefined) {
          value = typeMatch?.[1] === "s" ? shared[Number(v)] ?? "" : (Number.isFinite(Number(v)) ? Number(v) : v);
        }
      }
      if (col) cells[colToIndex(col)] = value;
    }
    rows.push(cells);
  }
  return rows;
}

// ---------- импорт реестра ----------
const cell = (row: (string | number)[], index: number) => {
  const v = row[index];
  return v === undefined || v === null ? "" : String(v).trim();
};

/** Строка таблицы «Реестр» → запись проекпа для API (ТЗ, 7.1). */
export function registryRowToProject(row: (string | number)[], index: number): Record<string, unknown> {
  // Индексы колонок по заголовку «Реестр» (строка 3 файла).
  return {
    title: cell(row, 1) || `Работа №${index}`,
    status: cell(row, 2),
    priority: cell(row, 3),
    blocker: cell(row, 4),
    missing: cell(row, 5),
    year: Number(cell(row, 8)) || 0,
    factoryNumber: cell(row, 9),
    revision: cell(row, 10),
    direction: cell(row, 11),
    task: cell(row, 12),
    customer: cell(row, 13),
    ownerId: "", // ответственный — по имени; см. below
    dueDate: excelSerialToDateValue(cell(row, 15)),
    kbStart: excelSerialToDateValue(cell(row, 16)),
    kbEnd: excelSerialToDateValue(cell(row, 17)),
    assemblyStart: excelSerialToDateValue(cell(row, 18)),
    assemblyEnd: excelSerialToDateValue(cell(row, 19)),
    needTests: cell(row, 20),
    testsStart: excelSerialToDateValue(cell(row, 21)),
    testsEnd: excelSerialToDateValue(cell(row, 22)),
    result: cell(row, 23),
    decision: cell(row, 24),
    note: cell(row, 26),
    docFolder: cell(row, 27),
    workNumber: index,
  };
}

function excelSerialToDateValue(value: string): string {
  const n = Number(value);
  if (!Number.isFinite(n) || value.trim() === "") return "";
  if (value.trim() === "") return "";
  return excelSerial(n);
}

/** Серийный номер даты Excel → «ГГГГ-ММ-ДД» (ТЗ, 7). */
export function excelSerial(n: number): string {
  if (!Number.isFinite(n) || n < 20000 || n > 80000) return "";
  return new Date(Date.UTC(1899, 11, 30) + Math.round(n) * 86400000).toISOString().slice(0, 10);
}

// ---------- экспорт ----------
export function exportRegistryCsv(works: Record<string, unknown>[]): string {
  const headers = ["№", "Изделие или тема", "Статус", "Приоритет", "Что мешает", "Чего не хватает", "Год", "Заводской №", "Ревизия", "Направление", "Что сделать", "Заказчик или основание", "Ответственный", "Плановый срок", "КБ: начало", "КБ: конец", "Сборка: начало", "Сборка: конец", "Нужны испытания", "Испытания: начало", "Испытания: конец", "Результат", "Решение", "Примечание", "Папка с документами"];
  const get = (w: Record<string, unknown>, key: string) => String(w[key] ?? "");
  const lines = [headers.map(csvCell).join(";")];
  for (const w of works) {
    lines.push([
      get(w, "workNumber"), get(w, "title"), get(w, "status"), get(w, "priority"),
      get(w, "blocker"), get(w, "missing"), get(w, "year"), get(w, "factoryNumber"),
      get(w, "revision"), get(w, "direction"), get(w, "task"), get(w, "customer"),
      get(w, "ownerId"), get(w, "dueDate"), get(w, "kbStart"), get(w, "kbEnd"),
      get(w, "assemblyStart"), get(w, "assemblyEnd"), get(w, "needTests"),
      get(w, "testsStart"), get(w, "testsEnd"), get(w, "result"), get(w, "decision"),
      get(w, "note"), get(w, "docFolder"),
    ].map(csvCell).join(";"));
  }
  return "﻿" + lines.join("\r\n");
}

function csvCell(value: string): string {
  if (/[";\r\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}
