"use client";
import { useState, type FormEvent } from "react";
import { Plus, Check, Send, Download, FileText, Paperclip, Pencil, Archive, CalendarDays, ListTodo, MessageSquare, FolderKanban, Trash2 } from "lucide-react";
import { Modal, Avatar, AvatarStack, StatusBadge, Select, ProjectImage } from "@/components/ui";
import { TASK_STATUS, ME, formatDate, relativeTime, type Workspace, type Project } from "@/lib/types";
import { api } from "@/lib/client";

export function ProjectDetail({ project, data, onClose, onRefresh, onEdit, onEditTask, onNotify, onUpload }: { project: Project; data: Workspace; onClose: () => void; onRefresh: () => Promise<void>; onEdit: (p: Project) => void; onEditTask: (id: string) => void; onNotify: (message: string, error?: boolean) => void; onUpload: (file: File, projectId: string) => Promise<void> }) {
  const [tab, setTab] = useState("tasks");
  const [taskTitle, setTaskTitle] = useState("");
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const projectTasks = data.tasks.filter(t => t.projectId === project.id);
  const projectComments = data.comments.filter(c => c.projectId === project.id);
  const files = data.documents.filter(d => d.projectId === project.id);
  const member = (id: string) => data.members.find(m => m.id === id);

  /** Выполняет запрос к API, обновляет данные и показывает результат. */
  async function run(action: () => Promise<unknown>, success?: string) {
    setBusy(true);
    try {
      await action();
      await onRefresh();
      if (success) onNotify(success);
      return true;
    } catch (e) {
      onNotify((e as Error).message, true);
      return false;
    } finally { setBusy(false); }
  }

  async function addTask(e: FormEvent) {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    if (await run(() => api("tasks", "POST", { title: taskTitle, projectId: project.id, assigneeId: ME, dueDate: project.dueDate }), "Задача добавлена")) setTaskTitle("");
  }
  async function addComment(e: FormEvent) {
    e.preventDefault();
    if (!comment.trim()) return;
    if (await run(() => api("comments", "POST", { projectId: project.id, text: comment }), "Комментарий добавлен")) setComment("");
  }
  const setTaskStatus = (id: string, status: string) => void run(() => api(`tasks/${id}`, "PATCH", { status }));
  function removeTask(id: string, title: string) {
    if (confirm(`Удалить задачу «${title}»?`)) void run(() => api(`tasks/${id}`, "DELETE"), "Задача удалена");
  }
  function complete() {
    const open = projectTasks.filter(t => t.status !== "done").length;
    if (!open || confirm(`Незавершённых задач: ${open}. Отметить их выполненными и закрыть работу?`)) void run(() => api(`projects/${project.id}`, "PATCH", { status: "Закрыта" }), "Работа завершена!");
  }
  async function toggleArchive() {
    if (await run(() => api(`projects/${project.id}`, "PATCH", { archived: !project.archived }), project.archived ? "Проект восстановлен" : "Проект перемещён в архив")) onClose();
  }

  return <Modal title={project.title} subtitle={project.code} onClose={onClose} wide>
    <div className="detail-summary">
      <div className="detail-summary-left"><div className="detail-photo"><ProjectImage src={project.image} title={project.title} /></div><div><StatusBadge status={project.status} /><p>{project.description}</p><span><FolderKanban size={14} />{project.category} <i />Заводской № {project.factoryNumber || "—"}</span></div></div>
      <div className="detail-actions"><button className="button secondary small" onClick={() => onEdit(project)}><Pencil size={14} />Изменить</button><button className="icon-button" title={project.archived ? "Восстановить из архива" : "Архивировать проект"} aria-label={project.archived ? "Восстановить из архива" : "Архивировать проект"} onClick={() => void toggleArchive()}><Archive size={18} /></button></div>
    </div>
    <div className="detail-info">
      <div><small>Ответственный</small><span><Avatar member={member(project.ownerId)} size={27} />{member(project.ownerId)?.name}</span></div>
      <div><small>Участники</small><AvatarStack members={data.members.filter(m => !m.removed && project.memberIds.includes(m.id))} size={27} /></div>
      <div><small>Срок выполнения</small><span><CalendarDays size={15} />{formatDate(project.dueDate)}</span></div>
      <div><small>Прогресс</small><span className="detail-progress"><strong>{project.progress}%</strong><i><b style={{ width: `${project.progress}%` }} /></i></span></div>
    </div>
    {(project.workNumber || project.year || project.direction) && <div className="detail-registry">
      <div><small>№ работы</small><span>{project.workNumber || "—"}</span></div>
      <div><small>Год</small><span>{project.year || "—"}</span></div>
      <div><small>Направление</small><span>{project.direction || "—"}</span></div>
      <div><small>Ревизия</small><span>{project.revision || "—"}</span></div>
      <div><small>Заказчик</small><span>{project.customer || "—"}</span></div>
      <div><small>КБ</small><span>{project.kbStart || "—"}{project.kbEnd ? ` → ${project.kbEnd}` : ""}</span></div>
      <div><small>Сборка</small><span>{project.assemblyStart || "—"}{project.assemblyEnd ? ` → ${project.assemblyEnd}` : ""}</span></div>
      <div><small>Испытания</small><span>{[project.needTests || "—", project.testsStart ? `${project.testsStart}${project.testsEnd ? " → " + project.testsEnd : ""}` : ""].filter(Boolean).join(" · ")}</span></div>
      <div><small>Результат / Решение</small><span>{[project.result, project.decision].filter(Boolean).join(" · ") || "—"}</span></div>
      <div><small>Что мешает</small><span>{project.blocker || "—"}</span></div>
      <div><small>Чего не хватает</small><span>{project.missing || "—"}</span></div>
      {project.note && <div><small>Примечание</small><span>{project.note}</span></div>}
    </div>}
    <div className="detail-tabs">
      <button className={tab === "tasks" ? "active" : ""} onClick={() => setTab("tasks")}><ListTodo size={16} />Задачи <span>{projectTasks.length}</span></button>
      <button className={tab === "comments" ? "active" : ""} onClick={() => setTab("comments")}><MessageSquare size={16} />Обсуждение <span>{projectComments.length}</span></button>
      <button className={tab === "files" ? "active" : ""} onClick={() => setTab("files")}><Paperclip size={16} />Файлы <span>{files.length}</span></button>
      <button className={tab === "remarks" ? "active" : ""} onClick={() => setTab("remarks")}><MessageSquare size={16} />Замечания <span>{data.remarks.filter(r => r.projectId === project.id && !r.resolvedDate).length}</span></button>
    </div>
    <div className="detail-content">
      {tab === "tasks" && <>
        <div className="detail-task-list">{projectTasks.map(t => <div className={`detail-task ${t.status === "done" ? "done" : ""}`} key={t.id}>
          <button className={`task-check ${t.status === "done" ? "checked" : ""}`} aria-label={t.status === "done" ? "Вернуть задачу в работу" : "Завершить задачу"} onClick={() => setTaskStatus(t.id, t.status === "done" ? "todo" : "done")}>{t.status === "done" && <Check size={13} />}</button>
          <button className="detail-task-title" onClick={() => onEditTask(t.id)}>{t.title}</button>
          <Avatar member={member(t.assigneeId)} size={25} />
          <Select label="Статус задачи" value={t.status} options={Object.entries(TASK_STATUS).map(([value, label]) => ({ value, label }))} onChange={v => setTaskStatus(t.id, v)} />
          <button className="icon-button" aria-label="Удалить задачу" onClick={() => removeTask(t.id, t.title)}><Trash2 size={15} /></button>
        </div>)}</div>
        <form className="inline-add" onSubmit={addTask}><Plus size={18} /><input placeholder="Добавить задачу в проект..." value={taskTitle} onChange={e => setTaskTitle(e.target.value)} /><button className="button primary small" disabled={busy || !taskTitle.trim()}>Добавить</button></form>
      </>}
      {tab === "comments" && <>
        <div className="comments-list">{projectComments.length ? projectComments.slice().reverse().map(c => <div className="comment" key={c.id}><Avatar member={member(c.memberId)} size={33} /><div><strong>{member(c.memberId)?.name}<time suppressHydrationWarning>{relativeTime(c.createdAt)}</time></strong><p>{c.text}</p></div></div>) : <div className="subtle-empty"><MessageSquare size={30} /><p>Пока нет комментариев. Начните обсуждение.</p></div>}</div>
        <form className="comment-form" onSubmit={addComment}><textarea rows={3} placeholder="Напишите комментарий команде..." value={comment} onChange={e => setComment(e.target.value)} /><button className="button primary small" disabled={busy || !comment.trim()}><Send size={15} />Отправить</button></form>
      </>}
      {tab === "files" && <>
        <div className="detail-files">{files.map(f => <a href={`/api/documents/${f.id}?download=1`} key={f.id}><span className="file-icon"><FileText size={21} /></span><span><strong>{f.name}</strong><small>{f.size} · {formatDate(f.createdAt)}</small></span><Download size={17} /></a>)}{!files.length && <div className="subtle-empty"><Paperclip size={30} /><p>Добавьте первый файл в проект</p></div>}</div>
        <label className="button secondary upload-label"><Plus size={16} />Загрузить файл<input type="file" hidden onChange={e => { const file = e.target.files?.[0]; e.target.value = ""; if (file) void onUpload(file, project.id); }} /></label>
      </>}
      {tab === "remarks" && <>
        <div className="comments-list">{data.remarks.filter(r => r.projectId === project.id).length ? data.remarks.filter(r => r.projectId === project.id).map(r => <div className={`comment ${r.resolvedDate ? "resolved" : ""}`} key={r.id}><div><strong>{r.text}<time suppressHydrationWarning>{r.createdDate}</time></strong><p>{!r.resolvedDate ? "Открыто" : `Устранено ${r.resolvedDate}`}</p></div></div>) : <div className="subtle-empty"><MessageSquare size={30} /><p>Замечаний к работе нет</p></div>}</div>
      </>}
    </div>
    <div className="modal-footer"><span className="saved-note"><Check size={14} />Все изменения сохраняются в базе</span><button className="button secondary" onClick={onClose}>Закрыть</button>{project.status !== "Закрыта" && project.status !== "Отменена" && <button className="button success" disabled={busy} onClick={complete}><Check size={16} />Закрыть работу</button>}</div>
  </Modal>;
}
