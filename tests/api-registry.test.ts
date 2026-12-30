import { describe, it, expect } from "vitest";
import { NextRequest } from "next/server";
import { routeGet, routePost, routePatch } from "@/lib/api-handler";

// ТЗ, раздел 6.1–6.5: REST API реестра.
// Вызываем обработчики напрямую на временной PGlite-БД (см. tests/setup.ts),
// боевую БД не трогаем.

function req(path: string, method: string, body?: unknown) {
  return new NextRequest(`http://localhost/api/${path}`, {
    method,
    headers: { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

async function post(path: string, body?: unknown) {
  const res = await routePost(req(path, "POST", body), [path]);
  return { status: res.status, json: (await res.json().catch(() => null)) as any };
}
async function patch(path: string, id: string, body?: unknown) {
  const res = await routePatch(req(`${path}/${id}`, "PATCH", body), [path, id]);
  return { status: res.status, json: (await res.json().catch(() => null)) as any };
}
async function get(path: string, id?: string) {
  const res = await routeGet(req(id ? `${path}/${id}` : path, "GET"), id ? [path, id] : [path]);
  return { status: res.status, json: (await res.json().catch(() => null)) as any };
}

describe("API реестра работ", () => {
  it("создание работы: статус по умолчанию «План», номер присваивается автоматически", async () => {
    const { status, json } = await post("projects", { title: "Тестовая работа" });
    expect(status).toBe(201);
    expect(json.status).toBe("План");
    expect(json.workNumber).toBeGreaterThan(0);
  });

  it("валидация: без изделия — 400", async () => {
    const { status } = await post("projects", { title: "  " });
    expect(status).toBe(400);
  });

  it("валидация: конец этапа раньше начала — 400", async () => {
    const { status } = await post("projects", {
      title: "Плохие даты", kbStart: "2026-02-01", kbEnd: "2026-01-01",
    });
    expect(status).toBe(400);
  });

  it("валидация: неизвестный статус — 400", async () => {
    const { status } = await post("projects", { title: "X", status: "Летает" });
    expect(status).toBe(400);
  });

  it("замечания: создание и закрытие датой устранения", async () => {
    const created = await post("projects", { title: "Работа с замечанием" });
    const workId = created.json.id;
    const remark = await post("remarks", { projectId: workId, text: "Заменить крепление" });
    expect(remark.status).toBe(201);
    const closed = await patch("remarks", remark.json.id, { resolvedDate: "2026-06-02" });
    expect(closed.json.resolvedDate).toBe("2026-06-02");
  });

  it("замеры испытаний: обязательна привязка к работе", async () => {
    const { status } = await post("test-runs", { date: "2026-06-01", place: "Стенд" });
    expect(status).toBe(400);
  });

  it("доработки: API хранит поля", async () => {
    const { status, json } = await post("improvements", {
      model: "Прототип А", change: "Усилить крепление", reason: "Вибрация",
    });
    expect(status).toBe(201);
    expect(json.model).toBe("Прототип А");
  });

  it("404 на несуществующую работу", async () => {
    const { status } = await get("projects", "no-such-id");
    expect(status).toBe(404);
  });
});
