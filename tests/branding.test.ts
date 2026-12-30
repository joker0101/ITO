import { describe, it, expect } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

// ТЗ, раздел 2: логотипы компании.
const root = join(__dirname, "..");
const read = (p: string) => readFileSync(join(root, p), "utf8");

describe("брендинг «Север»", () => {
  it("файлы логотипов лежат в public/", () => {
    expect(existsSync(join(root, "public/logo-sever.png"))).toBe(true); // главный (горизонтальный)
    expect(existsSync(join(root, "public/logo-sever-star.png"))).toBe(true); // звезда (квадрат)
  });

  it("главный логотип используется в боковой панели вместо SVG", () => {
    const sidebar = read("src/components/sidebar.tsx");
    expect(sidebar).toContain("/logo-sever.png");
    expect(sidebar).not.toContain("viewBox=\"0 0 36 40\"");
  });

  it("звезда — картинка по умолчанию для работ без фото", () => {
    const ui = read("src/components/ui.tsx");
    expect(ui).toContain("/logo-sever-star.png");
  });

  it("favicon подключён в layout", () => {
    const layout = read("src/app/layout.tsx");
    expect(layout).toContain("logo-sever");
  });
});
