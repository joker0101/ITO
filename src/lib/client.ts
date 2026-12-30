import type { Workspace } from "@/lib/types";

export async function api<T = unknown>(path: string, method = "GET", body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api/${path}`, { method, headers: { "Content-Type": "application/json" }, ...(body ? { body: JSON.stringify(body) } : {}) });
  } catch {
    throw new Error("Нет связи с сервером. Проверьте, что окно START.bat не закрыто.");
  }
  const data = await response.json().catch(() => ({ error: "Сервер вернул некорректный ответ" }));
  if (!response.ok) throw new Error(data.error || "Не удалось выполнить запрос");
  return data as T;
}
export async function refreshWorkspace(): Promise<Workspace> { return api<Workspace>("workspace"); }
