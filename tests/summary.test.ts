import { describe, it, expect } from "vitest";
import { buildSummary, type WorkRecord, type RemarkRecord } from "@/lib/registry";

// ТЗ, раздел 6.6: лист «Сводка» — цифры по выбранному году.
const works: WorkRecord[] = [
  { id: "w1", workNumber: 1, title: "Вектор 2", status: "В работе", priority: "Срочно", year: 2026, factoryNumber: "", revision: "", direction: "Новая разработка", task: "", customer: "", responsibleId: "m1", dueDate: "2026-05-01", kbStart: "", kbEnd: "", assemblyStart: "", assemblyEnd: "", needTests: true, testsStart: "", testsEnd: "", result: "", decision: "", blocker: "", missing: "", note: "", docFolder: "" },
  { id: "w2", workNumber: 2, title: "Орион", status: "Закрыта", priority: "Обычная", year: 2026, factoryNumber: "", revision: "", direction: "Новая разработка", task: "", customer: "", responsibleId: "m1", dueDate: "2026-01-01", kbStart: "", kbEnd: "", assemblyStart: "", assemblyEnd: "", needTests: false, testsStart: "", testsEnd: "", result: "Готово", decision: "В серию", blocker: "", missing: "", note: "", docFolder: "" },
  { id: "w3", workNumber: 3, title: "Кварц", status: "На паузе", priority: "Может подождать", year: 2026, factoryNumber: "", revision: "", direction: "Сборка и глубокая переделка", task: "", customer: "", responsibleId: "m2", dueDate: "2026-06-10", kbStart: "", kbEnd: "", assemblyStart: "", assemblyEnd: "", needTests: false, testsStart: "", testsEnd: "", result: "", decision: "", blocker: "Нет материала", missing: "", note: "", docFolder: "" },
  { id: "w4", workNumber: 4, title: "Лазер 5", status: "План", priority: "Обычная", year: 2025, factoryNumber: "", revision: "", direction: "Новая разработка", task: "", customer: "", responsibleId: "m1", dueDate: "2025-01-01", kbStart: "", kbEnd: "", assemblyStart: "", assemblyEnd: "", needTests: false, testsStart: "", testsEnd: "", result: "", decision: "", blocker: "", missing: "", note: "", docFolder: "" },
];
const remarks: RemarkRecord[] = [
  { id: "r1", workId: "w1", text: "Ошибка", createdDate: "", responsibleId: "", dueDate: "", resolvedDate: "" },
];
const today = "2026-06-01";

describe("сводка по году", () => {
  const s = buildSummary(works, remarks, 2026, today);

  it("таблица направление × статус только по выбранному году", () => {
    expect(s.byDirection["Новая разработка"]).toMatchObject({ "В работе": 1, "Закрыта": 1, "Всего": 2 });
    expect(s.byDirection["Сборка и глубокая переделка"]).toMatchObject({ "На паузе": 1, "Всего": 1 });
    expect(s.total).toBe(3);
  });

  it("«на что обратить внимание»", () => {
    expect(s.attention.overdue).toBe(1); // работа №1: срок 2026-05-01 < сегодня
    expect(s.attention.soon).toBe(1); // работа №3: срок 2026-06-10 в пределах 14 дней
    expect(s.attention.withOpenRemarks).toBe(1);
    expect(s.attention.withGaps).toBeGreaterThan(0);
  });

  it("«каких данных не хватает» — счётчики по полям", () => {
    expect(s.missing.result).toBe(2); // №1 и №3 без результата
    expect(s.missing.decision).toBe(2);
  });

  it("незакрытые по приоритету и что мешает", () => {
    expect(s.openByPriority["Срочно"]).toBe(1);
    expect(s.openByPriority["Может подождать"]).toBe(1);
    expect(s.blockers["Нет материала"]).toBe(1);
  });
});
