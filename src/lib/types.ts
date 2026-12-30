export type Member = { id: string; name: string; role: string; email: string; avatar: string; color: string; removed: boolean };
export type Project = { id: string; code: string; title: string; description: string; status: string; category: string; factoryNumber: string; image: string; priority: string; progress: number; totalTasks: number; completedTasks: number; dueDate: string; favorite: boolean; archived: boolean; ownerId: string; memberIds: string[]; createdAt: string; workNumber: number; year: number; revision: string; direction: string; customer: string; blocker: string; missing: string; kbStart: string; kbEnd: string; assemblyStart: string; assemblyEnd: string; needTests: string; testsStart: string; testsEnd: string; result: string; decision: string; note: string; docFolder: string; task: string };
export type Task = { id: string; projectId: string; title: string; description: string; status: string; priority: string; assigneeId: string; dueDate: string; completedAt: string | null; createdAt: string };
export type Comment = { id: string; projectId: string; memberId: string; text: string; createdAt: string };
export type Activity = { id: string; memberId: string; projectId: string | null; action: string; target: string; createdAt: string };
export type Document = { id: string; projectId: string | null; name: string; kind: string; size: string; createdAt: string };
export type Template = { id: string; title: string; description: string; category: string; icon: string; taskTitles: string[] };
export type Remark = { id: string; projectId: string; text: string; createdDate: string; responsibleId: string; dueDate: string; resolvedDate: string; createdAt: string };
export type Improvement = { id: string; model: string; change: string; reason: string; projectId: string | null; date: string; authorRole: string; verified: boolean; toRevision: string; revisionDone: string; link: string; createdAt: string };
export type TestRun = { id: string; projectId: string; date: string; place: string; conditions: string; engine: string; propeller: string; reduction: string; rpm: string; thrust: string; speed: string; temperature: string; runtime: string; verdict: string; comment: string; link: string; createdAt: string };
export type Workspace = { projects: Project[]; members: Member[]; tasks: Task[]; comments: Comment[]; activities: Activity[]; documents: Document[]; templates: Template[]; remarks: Remark[]; improvements: Improvement[]; testRuns: TestRun[] };
export type View = "projects" | "overview" | "registry" | "summary" | "remarks" | "improvements" | "tests" | "tasks" | "calendar" | "analytics" | "team" | "documents" | "templates";

/** Текущий пользователь рабочего пространства. */
export const ME = "m1";

export const STATUS: Record<string, { label: string; color: string; bg: string }> = {
  "План": { label: "План", color: "#7a64d9", bg: "#f0ecfc" },
  "В работе": { label: "В работе", color: "#ed8a24", bg: "#fff3e5" },
  "На паузе": { label: "На паузе", color: "#7a8799", bg: "#edf0f5" },
  "Закрыта": { label: "Закрыта", color: "#21a77a", bg: "#e8f8f0" },
  "Отменена": { label: "Отменена", color: "#9aa3b2", bg: "#f2f4f7" },
};
export const TASK_STATUS: Record<string, string> = { todo: "К выполнению", active: "В работе", review: "На проверке", done: "Готово" };

export function activeMembers(members: Member[]) { return members.filter(m => !m.removed); }

/** Дата в формате ГГГГ-ММ-ДД по местному времени. */
export function dateKey(date: Date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
export function inDays(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return dateKey(date);
}
export function daysUntil(value: string) {
  return Math.round((new Date(`${value}T00:00:00`).getTime() - new Date(`${dateKey()}T00:00:00`).getTime()) / 86400000);
}
export function formatDate(value: string, short = false) {
  if (!value) return "Без срока";
  const d = new Date(value.length === 10 ? value + "T12:00:00" : value);
  return d.toLocaleDateString("ru-RU", { day: "numeric", month: "short", ...(short ? {} : { year: "numeric" }) }).replace(" г.", "");
}
export function initials(name: string) { return name.split(" ").map(n => n[0]).slice(0, 2).join(""); }
export function shortName(name = "") {
  const [first, last] = name.split(" ");
  return last ? `${first} ${last[0]}.` : first;
}
export function relativeTime(value: string) {
  const minutes = Math.max(1, Math.round((Date.now() - new Date(value).getTime()) / 60000));
  if (minutes < 60) return `${minutes} мин. назад`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)} ч. назад`;
  return `${Math.floor(minutes / 1440)} дн. назад`;
}
export function completedWithin(tasks: Task[], days: number) {
  const since = Date.now() - days * 86400000;
  return tasks.filter(t => t.completedAt && new Date(t.completedAt).getTime() >= since).length;
}
