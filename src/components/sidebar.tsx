"use client";
import { LayoutDashboard, FolderKanban, CheckSquare, CalendarDays, ChartNoAxesCombined, Users, Files, Layers3, Settings2, CircleHelp, CircleAlert, Wrench, FlaskConical, ChevronDown, ChevronsUpDown, ArrowUpRight, MonitorDown, X } from "lucide-react";
import type { Member, View } from "@/lib/types";
import { Avatar } from "@/components/ui";

const navigation = [
  { id: "projects", label: "Проекты", icon: FolderKanban },
  { id: "overview", label: "Обзор", icon: LayoutDashboard },
  { id: "registry", label: "Реестр", icon: FolderKanban },
  { id: "summary", label: "Сводка", icon: ChartNoAxesCombined },
  { id: "remarks", label: "Замечания", icon: CircleAlert },
  { id: "improvements", label: "Доработки", icon: Wrench },
  { id: "tests", label: "Испытания", icon: FlaskConical },
  { id: "tasks", label: "Мои задачи", icon: CheckSquare },
  { id: "calendar", label: "Календарь", icon: CalendarDays },
] as const;
const company = [
  { id: "analytics", label: "Эффективность", icon: ChartNoAxesCombined },
  { id: "team", label: "Сотрудники", icon: Users },
  { id: "documents", label: "Документы", icon: Files },
  { id: "templates", label: "Шаблоны", icon: Layers3 },
] as const;

export function Sidebar({ view, onView, member, projectCount, taskCount, onHelp, onSettings, onInvite, mobileOpen, onClose, department, onRun }: { view: View; onView: (v: View) => void; member: Member; projectCount: number; taskCount: number; onHelp: () => void; onSettings: () => void; onInvite: () => void; mobileOpen: boolean; onClose: () => void; department: string; onRun: () => void }) {
  return <><div className={`sidebar-scrim ${mobileOpen ? "visible" : ""}`} onClick={onClose} /><aside className={`sidebar ${mobileOpen ? "mobile-open" : ""}`}>
    <a className="brand" href="/" aria-label="Север — главная"><img src="/logo-sever.png" alt="СЕВЕР" className="brand-logo big" /><button className="mobile-close" onClick={e => { e.preventDefault(); onClose(); }} aria-label="Закрыть меню"><X size={20} /></button></a>
    <button className="workspace-switch" onClick={onSettings}><span className="workspace-monogram">{department.replace(/^отдел\s+/i, "").trim()[0]?.toUpperCase() || "С"}</span><span><strong>{department}</strong><small>Рабочее пространство</small></span><ChevronsUpDown size={15} /></button>
    <div className="nav-label">РАБОЧЕЕ ПРОСТРАНСТВО</div>
    <nav>{navigation.map(item => <button key={item.id} className={`nav-item ${view === item.id ? "active" : ""}`} onClick={() => { onView(item.id); onClose(); }}><item.icon size={19} strokeWidth={1.8} /><span>{item.label}</span>{item.id === "registry" && <span className="nav-count">{projectCount}</span>}{item.id === "tasks" && <span className="nav-count task-count">{taskCount}</span>}</button>)}</nav>
    <div className="nav-label company-label">КОМПАНИЯ</div>
    <nav>{company.map(item => <button key={item.id} className={`nav-item ${view === item.id ? "active" : ""}`} onClick={() => { onView(item.id); onClose(); }}><item.icon size={19} strokeWidth={1.8} /><span>{item.label}</span></button>)}</nav>
    <div className="sidebar-bottom"><div className="team-invite"><div className="invite-icon"><Users size={21} /><span>+</span></div><strong>Вместе — эффективнее</strong><p>Добавьте коллег, чтобы<br />назначать им задачи.</p><button onClick={onInvite}>Добавить сотрудника <ArrowUpRight size={15} /></button></div><button className="nav-item run-item" onClick={() => { onRun(); onClose(); }}><MonitorDown size={18} /><span>Запуск на ПК</span></button><button className="nav-item" onClick={onSettings}><Settings2 size={18} /><span>Настройки</span></button><button className="nav-item" onClick={onHelp}><CircleHelp size={18} /><span>Помощь и поддержка</span></button><button className="sidebar-profile" onClick={onSettings}><Avatar member={member} size={36} /><span><strong>{member.name}</strong><small>{member.role}</small></span><ChevronDown size={15} /></button></div>
  </aside></>;
}
