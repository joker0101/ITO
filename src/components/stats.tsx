"use client";
import { FolderKanban, Clock3, CircleCheck, TrendingUp } from "lucide-react";
import type { Workspace } from "@/lib/types";

export function Stats({ data }: { data: Workspace }) {
  const projects = data.projects.filter(p => !p.archived);
  const ids = new Set(projects.map(p => p.id));
  const tasks = data.tasks.filter(t => ids.has(t.projectId));
  const done = tasks.filter(t => t.status === "done").length;
  const active = projects.filter(p => p.status === "В работе").length;
  const completed = projects.filter(p => p.status === "Закрыта").length;
  const planned = projects.filter(p => p.status === "План").length;
  const share = (part: number, total: number) => (total ? Math.round((part / total) * 100) : 0);
  const efficiency = share(done, tasks.length);
  const stats = [
    { title: "Всего проектов", value: projects.length, icon: FolderKanban, color: "blue", note: `ещё ${data.projects.length - projects.length} в архиве`, bar: projects.length ? 100 : 0 },
    { title: "В работе", value: active, icon: Clock3, color: "orange", note: `в плане: ${planned}`, bar: share(active, projects.length) },
    { title: "Завершено", value: completed, icon: CircleCheck, color: "green", note: `${share(completed, projects.length)}% от всех проектов`, bar: share(completed, projects.length) },
    { title: "Эффективность", value: `${efficiency}%`, icon: TrendingUp, color: "purple", note: `${done} из ${tasks.length} задач выполнено`, bar: efficiency },
  ];
  return <div className="stats-grid">{stats.map(s => <div className="stat-card" key={s.title}>
    <div className="stat-top"><span>{s.title}</span><span className={`stat-icon ${s.color}`}><s.icon size={18} strokeWidth={1.8} /></span></div>
    <div className="stat-middle"><strong>{s.value}</strong></div>
    <div className={`stat-bar ${s.color}`}><i style={{ width: `${s.bar}%` }} /></div>
    <div className="stat-bottom"><span>{s.note}</span></div>
  </div>)}</div>;
}
