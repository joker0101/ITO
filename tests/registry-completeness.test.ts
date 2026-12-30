import { describe, it, expect } from "vitest";
import { missingFields, isComplete, hasDateError, type WorkRecord } from "@/lib/registry";

// ТЗ, раздел 6.1 и 6.6: авто-поле «Не заполнено» и проверка «ошибка в датах».
const full: WorkRecord = {
  id: "w17",
  workNumber: 17,
  title: "Прототип А",
  status: "В работе",
  priority: "Срочно",
  year: 2026,
  factoryNumber: "4521",
  revision: "ред. 2",
  direction: "Новая разработка",
  task: "Создание корпуса",
  customer: "Контракт",
  responsibleId: "m1",
  dueDate: "2026-03-01",
  kbStart: "2026-01-10",
  kbEnd: "2026-02-10",
  assemblyStart: "2026-02-15",
  assemblyEnd: "2026-02-28",
  needTests: true,
  testsStart: "2026-03-01",
  testsEnd: "2026-03-05",
  result: "Успех",
  decision: "В серию",
  blocker: "",
  missing: "",
  note: "Запасной блок",
  docFolder: "https://example.invalid/folder",
};

describe("«Не заполнено»", () => {
  it("полностью заполненная работа — пустой список пробелов", () => {
    expect(missingFields(full)).toEqual([]);
    expect(isComplete(full)).toBe(true);
  });

  it("новая работа (только изделие) — перечислены все обязательные графы", () => {
    const fresh: WorkRecord = { ...full, year: 0, direction: "", responsibleId: "", dueDate: "", needTests: false, result: "", decision: "" };
    const missing = missingFields(fresh);
    expect(missing).toContain("год");
    expect(missing).toContain("направление");
    expect(missing).toContain("ответственный");
    expect(missing).toContain("плановый срок");
    expect(missing).toContain("нужны ли испытания");
    expect(missing).toContain("результат");
    expect(missing).toContain("решение");
    expect(isComplete(fresh)).toBe(false);
  });

  it("«Что мешает» обязательно только на паузе", () => {
    expect(missingFields({ ...full, status: "На паузе", blocker: "" })).toContain("что мешает");
    expect(missingFields({ ...full, status: "В работе", blocker: "" })).not.toContain("что мешает");
  });

  it("даты этапов обязательны, если этап начат", () => {
    const w = { ...full, kbStart: "2026-01-10", kbEnd: "" };
    expect(missingFields(w)).toContain("дата окончания");
  });
});

describe("«ошибка в датах»", () => {
  it("конец раньше начала — ошибка", () => {
    expect(hasDateError({ ...full, kbStart: "2026-02-01", kbEnd: "2026-01-01" })).toBe(true);
    expect(hasDateError({ ...full, assemblyStart: "2026-03-10", assemblyEnd: "2026-03-01" })).toBe(true);
    expect(hasDateError({ ...full, testsStart: "2026-04-01", testsEnd: "2026-03-01" })).toBe(true);
  });

  it("нормальные даты — без ошибки", () => {
    expect(hasDateError(full)).toBe(false);
  });

  it("пустые даты — не ошибка, а «не заполнено»", () => {
    expect(hasDateError({ ...full, kbStart: "", kbEnd: "" })).toBe(false);
  });
});
