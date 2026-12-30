import { describe, it, expect } from "vitest";
import { deadlineState, type WorkRecord } from "@/lib/registry";

// ТЗ, раздел 6.1: авто-поле «Контроль срока».
// Просрочено / срок в ближайшие 14 дней / норма. Закрытые и отменённые не контролируются.
const base: WorkRecord = {
  id: "w1", workNumber: 1, title: "Вектор 2", status: "В работе", priority: "Обычная",
  year: 2026, factoryNumber: "", revision: "", direction: "Новая разработка",
  task: "", customer: "", responsibleId: "m1", dueDate: "2026-06-15",
  kbStart: "", kbEnd: "", assemblyStart: "", assemblyEnd: "",
  needTests: false, testsStart: "", testsEnd: "", result: "", decision: "",
  blocker: "", missing: "", note: "", docFolder: "",
};

const today = "2026-06-01";

describe("«Контроль срока»", () => {
  it("плановый срок вчера — просрочено", () => {
    expect(deadlineState({ ...base, dueDate: "2026-05-31" }, today)).toBe("overdue");
  });

  it("срок сегодня — в ближайшие 14 дней (не просрочено)", () => {
    expect(deadlineState({ ...base, dueDate: "2026-06-01" }, today)).toBe("soon");
  });

  it("срок через 14 дней — soon; через 15 — норма", () => {
    expect(deadlineState({ ...base, dueDate: "2026-06-15" }, today)).toBe("soon");
    expect(deadlineState({ ...base, dueDate: "2026-06-16" }, today)).toBe("ok");
  });

  it("закрытая и отменённая работы не считаются просроченными", () => {
    expect(deadlineState({ ...base, status: "Закрыта", dueDate: "2026-01-01" }, today)).toBe("ok");
    expect(deadlineState({ ...base, status: "Отменена", dueDate: "2026-01-01" }, today)).toBe("ok");
  });

  it("без планового срока — норма (пробел виден в «Не заполнено»)", () => {
    expect(deadlineState({ ...base, dueDate: "" }, today)).toBe("ok");
  });
});
