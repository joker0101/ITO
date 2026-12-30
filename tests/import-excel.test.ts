import { describe, it, expect } from "vitest";
import { excelSerialToDate, normalizeWorkStatus } from "@/lib/registry";

// ТЗ, раздел 7: импорт из Excel.
// В xlsx даты хранятся серийными номерами (дней с 1899-12-30).
describe("импорт из Excel", () => {
  it("серийный номер → дата ГГГГ-ММ-ДД", () => {
    expect(excelSerialToDate(45566)).toBe("2024-10-01");
    expect(excelSerialToDate(46016)).toBe("2025-12-25");
    expect(excelSerialToDate(46285)).toBe("2026-09-20");
  });

  it("пустые и нечисловые значения → пустая строка", () => {
    expect(excelSerialToDate("")).toBe("");
    expect(excelSerialToDate("не дата")).toBe("");
    expect(excelSerialToDate(0)).toBe("");
  });

  it("все 18 статусов из выгрузки таблицы нормализуются в 5 справочных", () => {
    const fromExcel = ["Активна", "Закрыта", "В работе", "Завершена", "Пауза", "Черновик", "Отложено", "Ждёт", "Ожидание", "Тест", "Новая", "Отложен", "Тесты", "Приостановлена", "В производстве", "Открыта", "Отложена", "Отмена"];
    const official = ["План", "В работе", "На паузе", "Закрыта", "Отменена"];
    for (const s of fromExcel) {
      expect(official).toContain(normalizeWorkStatus(s));
    }
  });
});
