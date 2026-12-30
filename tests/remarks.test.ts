import { describe, it, expect } from "vitest";
import { isRemarkOpen, openRemarksCount, type RemarkRecord } from "@/lib/registry";

// ТЗ, раздел 6.3: пока дата «Устранено» не стоит — замечание открыто,
// и работа в реестре помечается счётчиком открытых замечаний.
const remarks: RemarkRecord[] = [
  { id: "r1", workId: "w17", text: "Убрать лишний слой", createdDate: "2026-01-05", responsibleId: "m2", dueDate: "2026-01-20", resolvedDate: "" },
  { id: "r2", workId: "w17", text: "Правка цвета", createdDate: "2026-01-05", responsibleId: "m2", dueDate: "2026-01-20", resolvedDate: "2026-01-12" },
  { id: "r3", workId: "w17", text: "Неверный текст", createdDate: "2026-01-06", responsibleId: "m3", dueDate: "", resolvedDate: "" },
  { id: "r4", workId: "w1", text: "Ошибка в макете", createdDate: "2026-01-07", responsibleId: "m1", dueDate: "", resolvedDate: "" },
];

describe("замечания", () => {
  it("пустая дата устранения = открыто", () => {
    expect(isRemarkOpen(remarks[0])).toBe(true);
    expect(isRemarkOpen(remarks[1])).toBe(false);
  });

  it("счётчик открытых замечаний по работе", () => {
    expect(openRemarksCount(remarks, "w17")).toBe(2);
    expect(openRemarksCount(remarks, "w1")).toBe(1);
    expect(openRemarksCount(remarks, "w999")).toBe(0);
  });

  it("устранение датой закрывает замечание", () => {
    const fixed = { ...remarks[0], resolvedDate: "2026-01-15" };
    expect(openRemarksCount([fixed, ...remarks.slice(1)], "w17")).toBe(1);
  });
});
