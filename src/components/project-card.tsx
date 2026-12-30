"use client";
import { useState } from "react";
import { Star, MoreHorizontal, CalendarDays, MessageSquare, Paperclip, ArrowUpRight, Flag, Check, Archive, Trash2 } from "lucide-react";
import { daysUntil, formatDate, type Project, type Member, type Workspace } from "@/lib/types";
import { AvatarStack, StatusBadge, ProjectImage } from "@/components/ui";

export function ProjectCard({ project: p, data, onOpen, onFavorite, onArchive, onDelete }: { project: Project; data: Workspace; onOpen: (p: Project) => void; onFavorite: (p: Project) => void; onArchive: (p: Project) => void; onDelete: (p: Project) => void }) {
  const [menu, setMenu] = useState(false);
  const members = p.memberIds.map(id => data.members.find(m => m.id === id && !m.removed)).filter(Boolean) as Member[];
  const comments = data.comments.filter(c => c.projectId === p.id).length;
  const files = data.documents.filter(d => d.projectId === p.id).length;
  const daysLeft = daysUntil(p.dueDate);
  const deadlineLabel = daysLeft < 0 ? "Просрочен" : daysLeft === 0 ? "Сегодня" : daysLeft === 1 ? "Завтра" : daysLeft <= 7 ? `${daysLeft} дн.` : "";
  const progressColor = p.status === "Закрыта" ? "#28b383" : p.status === "План" ? "#8b76dc" : "#f39b3e";
  return <article className={`project-card ${p.status}`}>
    <div className="project-card-top"><span className="project-code"><span className={`project-code-dot ${p.status}`} />{p.code}</span><div className="project-top-actions"><button className={`icon-button star-button ${p.favorite ? "is-favorite" : ""}`} aria-label={p.favorite ? "Убрать из избранного" : "Добавить в избранное"} onClick={() => onFavorite(p)}><Star size={17} fill={p.favorite ? "currentColor" : "none"} /></button><div className="menu-anchor"><button className="icon-button" aria-label="Действия с проектом" onClick={() => setMenu(!menu)}><MoreHorizontal size={20} /></button>{menu && <><div className="menu-dismiss" onClick={() => setMenu(false)} /><div className="dropdown-menu"><button onClick={() => { onOpen(p); setMenu(false); }}><ArrowUpRight size={15} />Открыть проект</button><button onClick={() => { onArchive(p); setMenu(false); }}><Archive size={15} />{p.archived ? "Восстановить" : "В архив"}</button><button className="danger" onClick={() => { onDelete(p); setMenu(false); }}><Trash2 size={15} />Удалить проект</button></div></>}</div></div></div>
    <button className="project-main" onClick={() => onOpen(p)}><div className="project-thumbnail"><ProjectImage src={p.image} title={p.title} /></div><div className="project-title-area"><h3>{p.title}</h3><p>{p.description}</p><div className="project-category"><span>{p.category}</span><i />Заводской № {p.factoryNumber || "—"}</div></div></button>
    <div className="project-status-row"><StatusBadge status={p.status} />{p.priority === "Срочно" && <span className="priority"><Flag size={12} fill="currentColor" />Срочный приоритет</span>}{p.status === "Закрыта" && p.completedTasks === p.totalTasks && <span className="completed-note"><Check size={13} />Работа завершена</span>}</div>
    <div className="project-progress"><div><span><strong>{p.completedTasks}</strong> из {p.totalTasks} задач</span><strong style={{ color: progressColor }}>{p.progress}%</strong></div><div className="progress-track"><span style={{ width: `${p.progress}%`, background: progressColor }} /></div></div>
    <div className="project-footer"><AvatarStack members={members} max={3} size={28} /><span className="project-deadline"><CalendarDays size={14} />{formatDate(p.dueDate, true)}{p.status !== "Закрыта" && p.status !== "Отменена" && deadlineLabel && <span className={daysLeft <= 2 ? "deadline-soon" : ""}>{deadlineLabel}</span>}</span><div className="project-counts"><button onClick={() => onOpen(p)} aria-label="Комментарии"><MessageSquare size={14} /><span>{comments}</span></button><button onClick={() => onOpen(p)} aria-label="Файлы проекта"><Paperclip size={14} /><span>{files}</span></button></div></div>
  </article>;
}
