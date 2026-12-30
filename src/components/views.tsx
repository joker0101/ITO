"use client";
import { useState } from "react";
import { Search, LayoutGrid, List, Plus, Check, CalendarDays, Flag, ChevronLeft, ChevronRight, Download, Mail, Users, FolderKanban, FileText, Trash2, Upload, Layers3, Wrench, Cpu, Settings2, ShieldCheck, ArrowUpRight, TrendingUp, Clock3, AlertTriangle, CircleCheck, Pencil } from "lucide-react";
import { Avatar, Empty, Modal, Select, StatusBadge } from "@/components/ui";
import { TASK_STATUS, ME, activeMembers, completedWithin, dateKey, formatDate, shortName, type Workspace, type Task, type Member, type Template } from "@/lib/types";
import { api } from "@/lib/client";

type Notify = (message: string, error?: boolean) => void;

/** Задачи без архивных проектов. */
const openTasks = (data: Workspace) => {
  const archived = new Set(data.projects.filter(p => p.archived).map(p => p.id));
  return data.tasks.filter(t => !archived.has(t.projectId));
};
const statusOptions = Object.entries(TASK_STATUS).map(([value, label]) => ({ value, label }));

export function TasksView({ data, onCreate, onEdit, onStatus }: { data: Workspace; onCreate: (status?: string) => void; onEdit: (t: Task) => void; onStatus: (id: string, status: string) => void }) {
  const [tab, setTab] = useState("mine");
  const [search, setSearch] = useState("");
  const [layout, setLayout] = useState("board");
  const all = openTasks(data);
  const filtered = all.filter(t => (tab !== "mine" || t.assigneeId === ME) && (tab !== "active" || t.status === "active") && (tab !== "done" || t.status === "done") && t.title.toLowerCase().includes(search.toLowerCase()));
  const projectTitle = (id: string) => data.projects.find(p => p.id === id)?.title;
  const member = (id: string) => data.members.find(m => m.id === id);
  const toggle = (t: Task) => onStatus(t.id, t.status === "done" ? "todo" : "done");

  return <>
    <div className="section-tabs">
      <button className={tab === "mine" ? "active" : ""} onClick={() => setTab("mine")}>Мои задачи <span>{all.filter(t => t.assigneeId === ME && t.status !== "done").length}</span></button>
      <button className={tab === "all" ? "active" : ""} onClick={() => setTab("all")}>Все задачи</button>
      <button className={tab === "active" ? "active" : ""} onClick={() => setTab("active")}>В работе</button>
      <button className={tab === "done" ? "active" : ""} onClick={() => setTab("done")}>Завершённые</button>
    </div>
    <div className="toolbar">
      <div className="search-field"><Search size={17} /><input placeholder="Поиск по задачам..." value={search} onChange={e => setSearch(e.target.value)} /></div>
      <div className="toolbar-right"><div className="view-switch">
        <button aria-label="Канбан" className={layout === "board" ? "active" : ""} onClick={() => setLayout("board")}><LayoutGrid size={17} /></button>
        <button aria-label="Список задач" className={layout === "list" ? "active" : ""} onClick={() => setLayout("list")}><List size={18} /></button>
      </div></div>
    </div>
    {layout === "board" ? <div className="kanban">{Object.entries(TASK_STATUS).map(([status, label]) => {
      const column = filtered.filter(t => t.status === status);
      return <section className={`kanban-column ${status}`} key={status} onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); const id = e.dataTransfer.getData("taskId"); if (id) onStatus(id, status); }}>
        <div className="kanban-heading"><span><i />{label}</span><b>{column.length}</b><button className="icon-button" onClick={() => onCreate(status)} aria-label={`Создать задачу: ${label}`}><Plus size={17} /></button></div>
        <div className="kanban-cards">{column.map(t => <article className="task-card" key={t.id} draggable onDragStart={e => e.dataTransfer.setData("taskId", t.id)}>
          <span className="task-project">{projectTitle(t.projectId)}</span>
          <button className="task-title" onClick={() => onEdit(t)}>{t.title}</button>
          <div className="task-card-bottom"><Avatar member={member(t.assigneeId)} size={27} /><span><CalendarDays size={12} />{formatDate(t.dueDate, true)}</span>{t.priority === "high" && <Flag size={13} color="#ef8b39" />}</div>
          <button className={`task-complete ${t.status === "done" ? "done" : ""}`} onClick={() => toggle(t)}><Check size={13} />{t.status === "done" ? "Выполнено" : "Завершить"}</button>
        </article>)}{!column.length && <div className="kanban-empty">Нет задач в этом статусе</div>}</div>
      </section>;
    })}</div> : <div className="table-card">
      <div className="table-row table-head"><span>Задача</span><span>Проект</span><span>Ответственный</span><span>Срок</span><span>Статус</span></div>
      {filtered.map(t => <div className="table-row task-table-row" key={t.id}>
        <span className="table-task-title"><button className={`task-check ${t.status === "done" ? "checked" : ""}`} aria-label={t.status === "done" ? "Вернуть в работу" : "Завершить задачу"} onClick={() => toggle(t)}>{t.status === "done" && <Check size={13} />}</button><button onClick={() => onEdit(t)}>{t.title}</button></span>
        <span>{projectTitle(t.projectId)}</span><Avatar member={member(t.assigneeId)} size={28} /><span>{formatDate(t.dueDate, true)}</span>
        <Select label="Статус задачи" value={t.status} options={statusOptions} onChange={v => onStatus(t.id, v)} />
      </div>)}
      {!filtered.length && <div className="subtle-empty"><CircleCheck size={28} /><p>Задач нет</p></div>}
    </div>}
  </>;
}

export function CalendarView({ data, onCreate, onProject, onTask }: { data: Workspace; onCreate: (date: string) => void; onProject: (id: string) => void; onTask: (t: Task) => void }) {
  const today = dateKey();
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [selected, setSelected] = useState(today);
  const year = month.getFullYear();
  const m = month.getMonth();
  const days = new Date(year, m + 1, 0).getDate();
  const offset = (month.getDay() + 6) % 7;
  const tasks = openTasks(data);
  const projects = data.projects.filter(p => !p.archived);
  const dayProjects = projects.filter(p => p.dueDate === selected);
  const dayTasks = tasks.filter(t => t.dueDate === selected);

  return <div className="calendar-layout">
    <section className="calendar-card">
      <div className="calendar-heading"><h2>{month.toLocaleDateString("ru-RU", { month: "long", year: "numeric" })}</h2><div>
        <button className="button secondary small" onClick={() => { setMonth(new Date(new Date().getFullYear(), new Date().getMonth(), 1)); setSelected(today); }}>Сегодня</button>
        <button className="icon-button" aria-label="Предыдущий месяц" onClick={() => setMonth(new Date(year, m - 1, 1))}><ChevronLeft size={19} /></button>
        <button className="icon-button" aria-label="Следующий месяц" onClick={() => setMonth(new Date(year, m + 1, 1))}><ChevronRight size={19} /></button>
      </div></div>
      <div className="calendar-weekdays">{["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"].map(d => <span key={d}>{d}</span>)}</div>
      <div className="calendar-grid">{Array.from({ length: Math.ceil((days + offset) / 7) * 7 }, (_, i) => {
        const d = i - offset + 1;
        if (d < 1 || d > days) return <span key={i} className="calendar-day outside" />;
        const key = dateKey(new Date(year, m, d));
        const events = [
          ...projects.filter(p => p.dueDate === key).map(p => ({ id: p.id, title: p.title, className: p.status })),
          ...tasks.filter(t => t.dueDate === key).map(t => ({ id: t.id, title: t.title, className: t.status === "done" ? "task done" : "task" })),
        ];
        return <button key={i} className={`calendar-day ${selected === key ? "selected" : ""}`} onClick={() => setSelected(key)}>
          <span className={key === today ? "today" : ""}>{d}</span>
          {events.slice(0, 3).map(e => <i className={e.className} key={e.id}>{e.title}</i>)}
          {events.length > 3 && <small>ещё {events.length - 3}</small>}
        </button>;
      })}</div>
    </section>
    <aside className="calendar-agenda">
      <div className="panel-heading"><h3>{formatDate(selected)}</h3><button className="icon-button" onClick={() => onCreate(selected)} aria-label="Добавить задачу на день"><Plus size={18} /></button></div>
      {dayProjects.map(p => <button className="agenda-item" key={p.id} onClick={() => onProject(p.id)}><span className={`agenda-dot ${p.status}`} /><div><strong>{p.title}</strong><small>Срок проекта</small><StatusBadge status={p.status} /></div><ChevronRight size={16} /></button>)}
      {dayTasks.map(t => <button className="agenda-item" key={t.id} onClick={() => onTask(t)}><span className="agenda-dot task" /><div><strong>{t.title}</strong><small>{data.projects.find(p => p.id === t.projectId)?.title} · {TASK_STATUS[t.status]}</small></div><ChevronRight size={16} /></button>)}
      {!dayProjects.length && !dayTasks.length && <div className="subtle-empty"><CalendarDays size={30} /><p>На этот день ничего не запланировано</p></div>}
      <button className="button secondary full" onClick={() => onCreate(selected)}><Plus size={16} />Добавить задачу</button>
    </aside>
  </div>;
}

/** Число выполненных задач по дням или неделям — по датам их завершения. */
function completionSeries(tasks: Task[], period: string) {
  const step = period === "days" ? 1 : 7;
  const count = period === "days" ? 14 : 8;
  const end = new Date();
  end.setHours(24, 0, 0, 0);
  return Array.from({ length: count }, (_, i) => {
    const to = new Date(end);
    to.setDate(to.getDate() - (count - 1 - i) * step);
    const from = new Date(to);
    from.setDate(from.getDate() - step);
    const value = tasks.filter(t => t.completedAt && new Date(t.completedAt) >= from && new Date(t.completedAt) < to).length;
    return { value, label: from.toLocaleDateString("ru-RU", { day: "2-digit", month: "2-digit" }) };
  });
}

export function AnalyticsView({ data, onNotify }: { data: Workspace; onNotify: Notify }) {
  const [period, setPeriod] = useState("weeks");
  const tasks = data.tasks;
  const done = tasks.filter(t => t.status === "done").length;
  const overdue = openTasks(data).filter(t => t.status !== "done" && t.dueDate < dateKey()).length;
  const series = completionSeries(tasks, period);
  const max = Math.max(1, ...series.map(s => s.value));
  const team = activeMembers(data.members).map(m => {
    const own = tasks.filter(t => t.assigneeId === m.id);
    const completed = own.filter(t => t.status === "done").length;
    return { member: m, total: own.length, completed, progress: own.length ? Math.round((completed / own.length) * 100) : 0 };
  });

  function exportReport() {
    const csv = "\uFEFFСотрудник;Задачи;Выполнено;Процент\n" + team.map(r => `${r.member.name};${r.total};${r.completed};${r.progress}%`).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "sever-efficiency.csv";
    a.click();
    URL.revokeObjectURL(url);
    onNotify("Отчёт экспортирован");
  }

  return <>
    <div className="analytics-summary">
      <div className="analytics-metric"><span className="stat-icon blue"><Check size={21} /></span><div><small>Выполнено задач</small><strong>{done}<span>из {tasks.length}</span></strong></div></div>
      <div className="analytics-metric"><span className="stat-icon orange"><Clock3 size={21} /></span><div><small>Задач в работе</small><strong>{tasks.filter(t => t.status === "active").length}<span>сейчас</span></strong></div></div>
      <div className="analytics-metric"><span className="stat-icon red"><AlertTriangle size={21} /></span><div><small>Просрочено задач</small><strong>{overdue}<span>не закрыты в срок</span></strong></div></div>
    </div>
    <div className="analytics-grid">
      <section className="chart-card">
        <div className="panel-heading"><div><h3>Динамика выполнения</h3><p>Сколько задач закрыто за каждый период</p></div><Select label="Период графика" value={period} onChange={setPeriod} options={[{ value: "weeks", label: "8 недель" }, { value: "days", label: "14 дней" }]} /></div>
        <div className="bar-chart">{series.map((s, i) => <div key={i} className="bar-column"><b>{s.value || ""}</b><i style={{ height: `${(s.value / max) * 100}%` }} /><span>{s.label}</span></div>)}</div>
      </section>
      <section className="chart-card">
        <div className="panel-heading"><h3>По сотрудникам</h3><button className="icon-button" onClick={exportReport} aria-label="Скачать CSV отчёт"><Download size={18} /></button></div>
        <div className="member-chart">{team.slice(0, 8).map(r => <div key={r.member.id}><Avatar member={r.member} size={29} /><span>{shortName(r.member.name)}</span><i><b style={{ width: `${r.progress}%` }} /></i><strong>{r.progress}%</strong></div>)}</div>
      </section>
    </div>
    <div className="analytics-bottom">
      <div><TrendingUp size={22} /><span><strong>За последние 7 дней выполнено задач: {completedWithin(tasks, 7)}</strong><p>Всего закрыто {tasks.length ? Math.round((done / tasks.length) * 100) : 0}% задач.</p></span></div>
      <button className="button secondary" onClick={exportReport}><Download size={16} />Экспорт отчёта</button>
    </div>
  </>;
}

export function TeamView({ data, onEdit, onRefresh, onNotify }: { data: Workspace; onEdit: (m: Member) => void; onRefresh: () => Promise<void>; onNotify: Notify }) {
  const [search, setSearch] = useState("");
  const [memberId, setMemberId] = useState<string | null>(null);
  const team = activeMembers(data.members);
  const filtered = team.filter(m => `${m.name} ${m.role}`.toLowerCase().includes(search.toLowerCase()));
  const member = team.find(m => m.id === memberId);

  async function remove(m: Member) {
    if (!confirm(`Удалить сотрудника «${m.name}» из команды? Его задачи перейдут вам.`)) return;
    try {
      await api(`members/${m.id}`, "DELETE");
      setMemberId(null);
      await onRefresh();
      onNotify("Сотрудник удалён из команды");
    } catch (e) { onNotify((e as Error).message, true); }
  }

  return <>
    <div className="toolbar"><div className="search-field"><Search size={17} /><input placeholder="Найти сотрудника..." value={search} onChange={e => setSearch(e.target.value)} /></div><span className="muted">Сотрудников: {team.length}</span></div>
    <div className="team-grid">{filtered.map(m => <article className="member-card" key={m.id}>
      <div className="member-card-top"><Avatar member={m} size={60} /><span className="member-role-badge">{m.id === ME ? "Это вы" : "Сотрудник"}</span></div>
      <h3>{m.name}</h3><p>{m.role}</p><a href={`mailto:${m.email}`}><Mail size={14} />{m.email}</a>
      <div className="member-card-stats"><span><FolderKanban size={15} />Проектов: {data.projects.filter(p => !p.archived && p.memberIds.includes(m.id)).length}</span><span><Check size={15} />Выполнено: {data.tasks.filter(t => t.assigneeId === m.id && t.status === "done").length}</span></div>
      <button className="button secondary full" onClick={() => setMemberId(m.id)}>Профиль сотрудника <ArrowUpRight size={15} /></button>
    </article>)}</div>
    {!filtered.length && <Empty icon={<Users size={30} />} title="Сотрудники не найдены" description="Попробуйте другой запрос" />}
    {member && <Modal title={member.name} subtitle={member.role} onClose={() => setMemberId(null)}>
      <div className="modal-body">
        <div className="member-profile"><Avatar member={member} size={80} /><a href={`mailto:${member.email}`}>{member.email}</a></div>
        <h3 className="profile-tasks-title">Задачи в работе</h3>
        {data.tasks.filter(t => t.assigneeId === member.id && t.status !== "done").slice(0, 8).map(t => <div className="profile-task" key={t.id}><span className="task-check" /><span>{t.title}</span><small>{TASK_STATUS[t.status]}</small></div>)}
        {!data.tasks.some(t => t.assigneeId === member.id && t.status !== "done") && <p className="muted">Открытых задач нет</p>}
      </div>
      <div className="modal-footer">
        {member.id !== ME && <button className="text-button danger footer-left" onClick={() => void remove(member)}><Trash2 size={14} />Удалить из команды</button>}
        <button className="button secondary" onClick={() => setMemberId(null)}>Закрыть</button>
        <button className="button primary" onClick={() => { setMemberId(null); onEdit(member); }}><Pencil size={15} />Изменить</button>
      </div>
    </Modal>}
  </>;
}

export function DocumentsView({ data, onUpload, onRefresh, onNotify }: { data: Workspace; onUpload: (file: File, projectId?: string) => Promise<void>; onRefresh: () => Promise<void>; onNotify: Notify }) {
  const [search, setSearch] = useState("");
  const [project, setProject] = useState("all");
  const filtered = data.documents.filter(d => d.name.toLowerCase().includes(search.toLowerCase()) && (project === "all" || d.projectId === project));

  async function remove(id: string, name: string) {
    if (!confirm(`Удалить «${name}»?`)) return;
    try { await api(`documents/${id}`, "DELETE"); await onRefresh(); onNotify("Документ удалён"); }
    catch (e) { onNotify((e as Error).message, true); }
  }

  return <>
    <div className="toolbar">
      <div className="search-field"><Search size={17} /><input placeholder="Поиск документов..." value={search} onChange={e => setSearch(e.target.value)} /></div>
      <Select label="Проект документа" value={project} onChange={setProject} options={[{ value: "all", label: "Все проекты" }, ...data.projects.map(p => ({ value: p.id, label: p.title }))]} />
      <label className="button primary"><Upload size={16} />Загрузить файл<input type="file" hidden onChange={e => { const file = e.target.files?.[0]; e.target.value = ""; if (file) void onUpload(file, project !== "all" ? project : undefined); }} /></label>
    </div>
    <div className="table-card documents-table">
      <div className="table-row table-head"><span>Название</span><span>Проект</span><span>Размер</span><span>Добавлен</span><span>Действия</span></div>
      {filtered.map(d => <div className="table-row" key={d.id}>
        <span className="document-name"><span className={`file-icon ${d.kind.toLowerCase()}`}><FileText size={21} /></span><span><strong>{d.name}</strong><small>{d.kind} документ</small></span></span>
        <span>{data.projects.find(p => p.id === d.projectId)?.title || "Общие документы"}</span><span>{d.size}</span><span>{formatDate(d.createdAt, true)}</span>
        <span className="document-actions"><a className="icon-button" href={`/api/documents/${d.id}?download=1`} aria-label="Скачать документ"><Download size={17} /></a><button className="icon-button danger" aria-label="Удалить документ" onClick={() => void remove(d.id, d.name)}><Trash2 size={17} /></button></span>
      </div>)}
    </div>
    {!filtered.length && <Empty icon={<FileText size={30} />} title="Документы не найдены" description="Загрузите файл или измените параметры поиска" />}
  </>;
}

export function TemplatesView({ data, onUse }: { data: Workspace; onUse: (t: Template) => void }) {
  const icons = { wrench: Wrench, cpu: Cpu, settings: Settings2, shield: ShieldCheck };
  return <>
    <div className="templates-banner"><span><Layers3 size={29} /></span><div><h2>Начните с проверенного процесса</h2><p>Готовые шаблоны помогут создать проект со списком задач за несколько секунд.</p></div></div>
    <div className="templates-grid">{data.templates.map((t, index) => {
      const Icon = icons[t.icon as keyof typeof icons] || Layers3;
      return <article className="template-card" key={t.id}>
        <div className={`template-icon color-${index % 4}`}><Icon size={30} /></div>
        <span className="template-category">{t.category}</span><h3>{t.title}</h3><p>{t.description}</p>
        <div className="template-task-preview">{t.taskTitles.slice(0, 3).map(title => <span key={title}><Check size={13} />{title}</span>)}<small>+ ещё {Math.max(0, t.taskTitles.length - 3)} задач</small></div>
        <button className="button secondary full" onClick={() => onUse(t)}>Использовать шаблон <ArrowUpRight size={15} /></button>
      </article>;
    })}</div>
  </>;
}
