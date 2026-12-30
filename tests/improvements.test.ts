import { describe, it, expect } from "vitest";
import { improvementState, type ImprovementRecord } from "@/lib/registry";

// ТЗ, раздел 6.4: состояние доработки считается из полей.
// Нужно проверить / нужно решение / ждёт внесения / внесено / не вносим.
const base: ImprovementRecord = {
  id: "d1", model: "Прототип А", change: "Усилить крепление", reason: "Вибрация",
  workId: "w17", date: "2026-02-01", authorRole: "Инженер-конструктор",
  verified: false, toRevision: "", revisionDone: "", link: "",
};

describe("состояние доработки", () => {
  it("не проверено → «нужно проверить»", () => {
    expect(improvementState(base)).toBe("check");
  });

  it("проверено, решение не принято → «нужно решение»", () => {
    expect(improvementState({ ...base, verified: true, toRevision: "" })).toBe("decide");
    expect(improvementState({ ...base, verified: true, toRevision: "Не решено" })).toBe("decide");
  });

  it("вносить Да, ревизия не указана → «ждёт внесения»", () => {
    expect(improvementState({ ...base, verified: true, toRevision: "Да" })).toBe("pending");
  });

  it("ревизия указана → «внесено»", () => {
    expect(improvementState({ ...base, verified: true, toRevision: "Да", revisionDone: "ред. 3" })).toBe("done");
  });

  it("вносить Нет → «не вносим»", () => {
    expect(improvementState({ ...base, verified: true, toRevision: "Нет" })).toBe("rejected");
  });
});
