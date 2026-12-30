// Справочники и правила реестра инновационного отдела (ТЗ, разделы 5–6).
// Чистая логика без доступа к БД: используется и на сервере, и в интерфейсе.

export const WORK_STATUSES = ["План", "В работе", "На паузе", "Закрыта", "Отменена"] as const;
export type WorkStatus = (typeof WORK_STATUSES)[number];

export const PRIORITIES = ["Срочно", "Обычная", "Может подождать"] as const;
export const ROLES = ["Руководитель отдела", "Ведущий инженер-конструктор", "Инженер-конструктор", "Инженер-испытатель", "Мастер опытного участка"] as const;
export const DIRECTIONS = ["Сборка и глубокая переделка", "Доработка, ремонт, обслуживание", "Узлы, двигатели, стенд", "Новая разработка"] as const;
export const BLOCKERS = ["Нет материала", "Нет чертежа", "Ждём решения", "Нет людей", "Другое, см. примечание"] as const;
export const DECISIONS = ["В серию", "Доработать", "Отказаться", "Сдано заказчику", "Решение не требуется"] as const;
export const CUSTOMERS = ["Контракт", "Заявка", "Бюджет", "Идея", "Внутреннее"] as const;
export const REVISION_CHOICES = ["Да", "Нет", "Не решено"] as const;
export const TEST_PLACES = ["Стенд", "На воде", "На суше", "В цехе"] as const;
export const TEST_VERDICTS = ["Прошло", "Есть замечания", "Не прошло"] as const;
export const YEARS = [2025, 2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033, 2034, 2035] as const;

// Нормализация 18 вариантов статуса из таблицы Excel в 5 справочных (ТЗ, 5.1).
const STATUS_ALIASES: Record<string, string> = {
  "план": "План", "черновик": "План", "новая": "План", "открыта": "План",
  "в работе": "В работе", "активна": "В работе", "в производстве": "В работе", "тест": "В работе", "тесты": "В работе",
  "на паузе": "На паузе", "пауза": "На паузе", "приостановлена": "На паузе", "отложено": "На паузе", "отложен": "На паузе", "отложена": "На паузе", "ждёт": "На паузе", "ожидание": "На паузе",
  "закрыта": "Закрыта", "завершена": "Закрыта",
  "отменена": "Отменена", "отмена": "Отменена",
};

export function normalizeWorkStatus(value: unknown): string {
  if (typeof value !== "string") return "План";
  return STATUS_ALIASES[value.trim().toLowerCase()] ?? "План";
}

export function normalizePriority(value: unknown): string {
  if (value === "high") return "Срочно";
  if (value === "normal") return "Обычная";
  if (typeof value === "string" && (PRIORITIES as readonly string[]).includes(value)) return value;
  return "Обычная";
}

export type StageDates = {
  kbStart: string; kbEnd: string;
  assemblyStart: string; assemblyEnd: string;
  testsStart: string; testsEnd: string;
};

export type WorkRecord = StageDates & {
  id: string;
  workNumber: number;
  title: string;
  status: string;
  priority: string;
  year: number;
  factoryNumber: string;
  revision: string;
  direction: string;
  task: string;
  customer: string;
  responsibleId: string;
  dueDate: string;
  needTests: boolean | null;
  result: string;
  decision: string;
  blocker: string;
  missing: string;
  note: string;
  docFolder: string;
};

const STAGES: ReadonlyArray<readonly [keyof StageDates, keyof StageDates]> = [
  ["kbStart", "kbEnd"],
  ["assemblyStart", "assemblyEnd"],
  ["testsStart", "testsEnd"],
];

/** Авто-поле «Не заполнено»: список пустых обязательных граф (ТЗ, 6.1). */
export function missingFields(w: WorkRecord): string[] {
  const out: string[] = [];
  if (!w.year) out.push("год");
  if (!w.direction.trim()) out.push("направление");
  if (!w.responsibleId) out.push("ответственный");
  if (!w.status.trim()) out.push("статус");
  if (w.needTests !== true) out.push("нужны ли испытания");
  if (!w.dueDate) out.push("плановый срок");
  let needStart = false;
  let needEnd = false;
  for (const [startKey, endKey] of STAGES) {
    if (w[startKey] && !w[endKey]) needEnd = true;
    if (w[endKey] && !w[startKey]) needStart = true;
  }
  if (needStart) out.push("дата начала");
  if (needEnd) out.push("дата окончания");
  if (w.needTests === true && (!w.testsStart || !w.testsEnd)) out.push("дата испытаний");
  if (!w.result.trim()) out.push("результат");
  if (!w.decision.trim()) out.push("решение");
  if (w.status === "На паузе" && !w.blocker.trim()) out.push("что мешает");
  return out;
}

export function isComplete(w: WorkRecord): boolean {
  return missingFields(w).length === 0;
}

/** «Ошибка в датах»: конец этапа раньше начала. */
export function hasDateError(w: StageDates): boolean {
  return STAGES.some(([startKey, endKey]) => Boolean(w[startKey] && w[endKey] && w[endKey] < w[startKey]));
}

export type DeadlineState = "overdue" | "soon" | "ok";

function addDays(date: string, days: number): string {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

/** Авто-поле «Контроль срока»: просрочено / срок в ближайшие 14 дней / норма. */
export function deadlineState(w: WorkRecord, today: string): DeadlineState {
  if (w.status === "Закрыта" || w.status === "Отменена") return "ok";
  if (!w.dueDate) return "ok";
  if (w.dueDate < today) return "overdue";
  if (w.dueDate <= addDays(today, 14)) return "soon";
  return "ok";
}

export type RemarkRecord = {
  id: string;
  workId: string;
  text: string;
  createdDate: string;
  responsibleId: string;
  dueDate: string;
  resolvedDate: string;
};

/** Пока дата «Устранено» не стоит — замечание открыто (ТЗ, 6.3). */
export function isRemarkOpen(r: RemarkRecord): boolean {
  return !r.resolvedDate;
}

export function openRemarksCount(remarks: RemarkRecord[], workId: string): number {
  return remarks.filter(r => r.workId === workId && isRemarkOpen(r)).length;
}

export type ImprovementRecord = {
  id: string;
  model: string;
  change: string;
  reason: string;
  workId: string;
  date: string;
  authorRole: string;
  verified: boolean;
  toRevision: string;
  revisionDone: string;
  link: string;
};

export type ImprovementState = "check" | "decide" | "pending" | "done" | "rejected";

/** Состояние доработки считается из полей (ТЗ, 6.4). */
export function improvementState(i: ImprovementRecord): ImprovementState {
  if (!i.verified) return "check";
  if (i.toRevision === "Нет") return "rejected";
  if (i.revisionDone.trim()) return "done";
  if (i.toRevision === "Да") return "pending";
  return "decide";
}

export const IMPROVEMENT_STATES: Record<ImprovementState, string> = {
  check: "Нужно проверить",
  decide: "Нужно решение",
  pending: "Ждёт внесения",
  done: "Внесено",
  rejected: "Не вносим",
};

export type Summary = {
  year: number;
  total: number;
  byDirection: Record<string, Record<string, number>>;
  attention: { withGaps: number; complete: number; overdue: number; soon: number; withOpenRemarks: number };
  missing: Record<string, number>;
  openByPriority: Record<string, number>;
  blockers: Record<string, number>;
};

// Ключи «каких данных не хватает» для сводки.
const MISSING_KEYS: Record<string, string> = {
  "год": "year", "направление": "direction", "ответственный": "responsible", "статус": "status",
  "нужны ли испытания": "needTests", "плановый срок": "dueDate", "дата начала": "startDate",
  "дата окончания": "endDate", "дата испытаний": "testsDate", "результат": "result",
  "решение": "decision", "что мешает": "blocker",
};

/** Сводка по реестру за выбранный год (ТЗ, 6.6). */
export function buildSummary(works: WorkRecord[], remarks: RemarkRecord[], year: number, today: string): Summary {
  const rows = works.filter(w => w.year === year);
  const byDirection: Record<string, Record<string, number>> = {};
  const missing: Record<string, number> = {};
  const openByPriority: Record<string, number> = {};
  const blockers: Record<string, number> = {};
  let withGaps = 0;
  let complete = 0;
  let overdue = 0;
  let soon = 0;
  let withOpenRemarks = 0;
  const openRemarkWorkIds = new Set(remarks.filter(isRemarkOpen).map(r => r.workId));

  for (const w of rows) {
    const dir = w.direction.trim() || "Другое или не указано";
    const bucket = (byDirection[dir] ??= { "План": 0, "В работе": 0, "На паузе": 0, "Закрыта": 0, "Отменена": 0, "Без статуса": 0, "Всего": 0 });
    if ((WORK_STATUSES as readonly string[]).includes(w.status)) bucket[w.status] += 1;
    else bucket["Без статуса"] += 1;
    bucket["Всего"] += 1;

    const miss = missingFields(w);
    if (miss.length) withGaps += 1;
    else complete += 1;
    for (const f of miss) {
      const key = MISSING_KEYS[f] ?? f;
      missing[key] = (missing[key] ?? 0) + 1;
    }

    const dl = deadlineState(w, today);
    if (dl === "overdue") overdue += 1;
    if (dl === "soon") soon += 1;

    if (openRemarkWorkIds.has(w.id)) withOpenRemarks += 1;

    if (w.status !== "Закрыта" && w.status !== "Отменена") {
      const p = (PRIORITIES as readonly string[]).includes(w.priority) ? w.priority : "Приоритет не указан";
      openByPriority[p] = (openByPriority[p] ?? 0) + 1;
      if (w.blocker.trim()) blockers[w.blocker] = (blockers[w.blocker] ?? 0) + 1;
    }
  }
  return { year, total: rows.length, byDirection, attention: { withGaps, complete, overdue, soon, withOpenRemarks }, missing, openByPriority, blockers };
}

/** Серийный номер даты Excel → «ГГГГ-ММ-ДД» (ТЗ, 7). */
export function excelSerialToDate(value: unknown): string {
  const n = typeof value === "number" ? value : typeof value === "string" && value.trim() !== "" ? Number(value) : NaN;
  if (!Number.isFinite(n) || n < 20000 || n > 80000) return "";
  return new Date(Date.UTC(1899, 11, 30) + Math.round(n) * 86400000).toISOString().slice(0, 10);
}

const PRIORITY_WEIGHT: Record<string, number> = { "Срочно": 0, "Обычная": 1, "Может подождать": 2 };

/**
 * Порядок реестра по умолчанию (ТЗ, 6.1): срочные сверху,
 * закрытые с пробелами — последними.
 */
export function compareWorks(a: WorkRecord, b: WorkRecord): number {
  const group = (w: WorkRecord) => {
    if (w.status === "Закрыта" || w.status === "Отменена") return isComplete(w) ? 1 : 2;
    return 0;
  };
  const ga = group(a);
  const gb = group(b);
  if (ga !== gb) return ga - gb;
  const pa = PRIORITY_WEIGHT[a.priority] ?? 3;
  const pb = PRIORITY_WEIGHT[b.priority] ?? 3;
  if (pa !== pb) return pa - pb;
  const da = a.dueDate || "9999-12-31";
  const db = b.dueDate || "9999-12-31";
  if (da !== db) return da < db ? -1 : 1;
  return a.workNumber - b.workNumber;
}

/** Преобразование строки проекта из БД в запись реестра для расчётов. */
export function toWorkRecord(p: {
  id: string; workNumber: number; title: string; status: string; priority: string; year: number;
  factoryNumber: string; revision: string; direction: string; task: string; customer: string;
  ownerId: string; dueDate: string; kbStart: string; kbEnd: string; assemblyStart: string; assemblyEnd: string;
  needTests: string; testsStart: string; testsEnd: string; result: string; decision: string;
  blocker: string; missing: string; note: string; docFolder: string;
}): WorkRecord {
  return {
    id: p.id,
    workNumber: p.workNumber,
    title: p.title,
    status: p.status,
    priority: p.priority,
    year: p.year,
    factoryNumber: p.factoryNumber,
    revision: p.revision,
    direction: p.direction,
    task: p.task,
    customer: p.customer,
    responsibleId: p.ownerId,
    dueDate: p.dueDate,
    kbStart: p.kbStart,
    kbEnd: p.kbEnd,
    assemblyStart: p.assemblyStart,
    assemblyEnd: p.assemblyEnd,
    needTests: p.needTests === "Да" ? true : p.needTests === "Нет" ? false : null,
    testsStart: p.testsStart,
    testsEnd: p.testsEnd,
    result: p.result,
    decision: p.decision,
    blocker: p.blocker,
    missing: p.missing,
    note: p.note,
    docFolder: p.docFolder,
  };
}

export function toRemarkRecord(r: { id: string; projectId: string; text: string; createdDate: string; responsibleId: string; dueDate: string; resolvedDate: string }): RemarkRecord {
  return { ...r, workId: r.projectId };
}

export function toImprovementRecord(i: { id: string; model: string; change: string; reason: string; projectId: string | null; date: string; authorRole: string; verified: boolean; toRevision: string; revisionDone: string; link: string }): ImprovementRecord {
  return { ...i, workId: i.projectId ?? "" };
}

