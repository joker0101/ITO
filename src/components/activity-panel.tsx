"use client";
import { Plus, ArrowUpRight, Check, MessageSquare, FolderPlus, ChevronRight, Sparkles } from "lucide-react";
import { activeMembers, completedWithin, relativeTime, shortName, ME, type Workspace } from "@/lib/types";
import { Avatar } from "@/components/ui";

export function ActivityPanel({ data, onInvite, onTeam, onProject, onActivity }: { data: Workspace; onInvite: () => void; onTeam: () => void; onProject: (id: string) => void; onActivity: () => void }) {
  const team = activeMembers(data.members);
  const week = completedWithin(data.tasks, 7);
  return <aside className="activity-panel">
    <section className="team-panel">
      <div className="panel-heading"><h3>Команда отдела <span>{team.length}</span></h3><button className="icon-button" onClick={onInvite} aria-label="Добавить сотрудника"><Plus size={18} /></button></div>
      <div className="team-list">{team.slice(0, 4).map(m => <button className="team-person" key={m.id} onClick={onTeam}><Avatar member={m} size={32} /><span><strong>{m.name}</strong><small>{m.role}</small></span>{m.id === ME && <span className="you-label">Вы</span>}</button>)}</div>
      <button className="text-button team-all" onClick={onTeam}>Все сотрудники <ArrowUpRight size={14} /></button>
    </section>
    <section className="activity-section">
      <div className="panel-heading"><h3>Активность</h3></div>
      <div className="timeline">{data.activities.slice(0, 3).map(a => {
        const member = data.members.find(m => m.id === a.memberId);
        return <button className="activity-item" key={a.id} onClick={() => a.projectId && onProject(a.projectId)}>
          <div className="activity-avatar"><Avatar member={member} size={29} /><span className={`activity-type ${a.action.includes("заверш") ? "green" : "blue"}`}>{a.action.includes("заверш") ? <Check size={9} /> : a.action.includes("комментар") ? <MessageSquare size={9} /> : <FolderPlus size={9} />}</span></div>
          <div><p><strong>{shortName(member?.name)}</strong> {a.action}</p><span className="activity-target">{a.target}</span><time suppressHydrationWarning>{relativeTime(a.createdAt)}</time></div>
        </button>;
      })}{!data.activities.length && <p className="muted timeline-empty">Здесь появятся действия команды</p>}</div>
      {!!data.activities.length && <button className="text-button activity-all" onClick={onActivity}>Вся активность <ChevronRight size={14} /></button>}
    </section>
    <div className="insight-card"><span className="insight-icon"><Sparkles size={18} /></span><div><strong>За 7 дней</strong><p>{week ? `Команда выполнила задач: ${week}.` : "Выполненных задач пока нет."}</p></div></div>
  </aside>;
}
