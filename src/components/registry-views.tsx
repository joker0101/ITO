"use client";
import { useState } from "react";
import { Search, Flag, AlertTriangle, CircleAlert, CircleCheck, FileWarning, Wrench, FlaskConical, Plus, Pencil, Trash2, CircleDot, Clock, Download, Upload, FileSpreadsheet } from "lucide-react";
import { Empty, Select, StatusBadge } from "@/components/ui";
import { activeMembers, dateKey, formatDate, type Workspace, type Project, type Remark, type Improvement, type TestRun, type Member } from "@/lib/types";
import { api } from "@/lib/client";
import { WORK_STATUSES, PRIORITIES, normalizeWorkStatus, normalizePriority, missingFields, deadlineState, openRemarksCount, improvementState, IMPROVEMENT_STATES, buildSummary, compareWorks, toWorkRecord, toRemarkRecord, toImprovementRecord, type ImprovementState } from "@/lib/registry";

type Notify = (message: string, error?: boolean) => void;

const STATUS_STYLE: Record<string, { color: string; bg: string }> = {
  "План": { color: "#7a64d9", bg: "#f0ecfc" },
  "В работе": { color: "#ed8a24", bg: "#fff3e5" },
  "На паузе": { color: "#7a8799", bg: "#edf0f5" },
  "Закрыта": { color: "#21a77a", bg: "#e8f8f0" },
  "Отменена": { color: "#9aa3b2", bg: "#f2f4f7" },
};

function statusBadge(status: string) {
  const s = STATUS_STYLE[status] ?? STATUS_STYLE["План"];
  return <span className="status-badge" style={{ color: s.color, background: s.bg }}><i style={{ background: s.color }} />{status}</span>;
}

function priorityTag(priority: string) {
  const color = priority === "Срочно" ? "#e34d55" : priority === "Обычная" ? "#5b8fee" : "#9aa3b2";
  return <span className="priority-tag" style={{ color, background: `${color}1a` }}><Flag size={11} />{priority}</span>;
}

function workRecord(p: Project) {
  return toWorkRecord(p as unknown as Parameters<typeof toWorkRecord>[0]);
}

/** Главная таблица реестра работ (ТЗ, 6.1). */
export function RegistryView({ data, onOpen, onRefresh, onNotify, onImport }: { data: Workspace; onOpen: (p: Project) => void; onRefresh: () => Promise<void>; onNotify: Notify; onImport: () => void }) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [year, setYear] = useState("all");
  const today = dateKey();
  const works = data.projects.filter(p => !p.archived)
    .map(p => workRecord(p))
    .sort(compareWorks);
  const remarkRecords = data.remarks.map(toRemarkRecord);
  const countOpen = (workId: string) => openRemarksCount(remarkRecords, workId);
  const filtered = works.filter(w => (status === "all" || w.status === status)
    && (year === "all" || String(w.year) === year)
    && `${w.workNumber} ${w.title} ${w.factoryNumber} ${w.direction}`.toLowerCase().includes(search.toLowerCase()));

  async function remove(p: Project) {
    if (!confirm(`Удалить работу «${p.title}»?`)) return;
    try { await api(`projects/${p.id}`, "DELETE"); await onRefresh(); onNotify("Работа удалена"); }
    catch (e) { onNotify((e as Error).message, true); }
  }

  return <>
    <div className="toolbar">
      <div className="search-field"><Search size={17} /><input placeholder="Поиск по работам..." value={search} onChange={e => setSearch(e.target.value)} /></div>
      <Select label="Статус" value={status} onChange={setStatus} options={[{ value: "all", label: "Все статусы" }, ...WORK_STATUSES.map(s => ({ value: s, label: s }))]} />
      <Select label="Год" value={year} onChange={setYear} options={[{ value: "all", label: "Все годы" }, ...Array.from(new Set(works.map(w => w.year).filter(Boolean))).sort((a, b) => b - a).map(y => ({ value: String(y), label: String(y) }))]} />
      <div className="toolbar-right">
        <a className="button secondary" href="/api/export" target="_blank" rel="noreferrer"><Download size={15} />Экспорт CSV</a>
        <button className="button secondary" onClick={onImport}><Upload size={15} />Импорт из Excel</button>
      </div>
    </div>
    <div className="table-card registry-table">
      <div className="table-row table-head">
        <span>№</span><span>Изделие или тема</span><span>Статус</span><span>Приоритет</span><span>Направление</span>
        <span>Ответственный</span><span>Плановый срок</span><span>Контроль срока</span><span>Не заполнено</span><span>Замечания</span><span>Действия</span>
      </div>
      {filtered.map(w => {
        const missing = missingFields(w);
        const dl = deadlineState(w, today);
        const openRemarks = countOpen(w.id);
        const project = data.projects.find(p => p.id === w.id);
        return <div className="table-row" key={w.id}>
          <span className="registry-number">{w.workNumber}</span>
          <span className="registry-title"><button onClick={() => project && onOpen(project)}>{w.title}</button><small>{w.factoryNumber && `Зав. № ${w.factoryNumber}`}{w.year && ` · ${w.year}`}</small></span>
          <span>{statusBadge(w.status)}</span>
          <span>{priorityTag(w.priority)}</span>
          <span className="muted-cell">{w.direction || "—"}</span>
          <span className="muted-cell">{data.members.find(m => m.id === w.responsibleId)?.name || "—"}</span>
          <span>{w.dueDate ? formatDate(w.dueDate, true) : "—"}</span>
          <span>{dl === "overdue" ? <span className="deadline overdue"><AlertTriangle size={12} />Просрочено</span> : dl === "soon" ? <span className="deadline soon"><Clock size={12} />14 дней</span> : <span className="deadline ok">Ок</span>}</span>
          <span>{missing.length ? <span className="gaps" title={missing.join(", ")}><FileWarning size={12} />{missing.length}</span> : <span className="deadline ok">Без пробелов</span>}</span>
          <span>{openRemarks ? <span className="deadline overdue"><CircleAlert size={12} />{openRemarks}</span> : <span className="deadline ok">0</span>}</span>
          <span className="document-actions">
            {project && <button className="icon-button" aria-label="Изменить" onClick={() => onOpen(project)}><Pencil size={15} /></button>}
            <button className="icon-button danger" aria-label="Удалить" onClick={() => project && remove(project)}><Trash2 size={15} /></button>
          </span>
        </div>;
      })}
    </div>
    {!filtered.length && <Empty icon={<FileSpreadsheet size={30} />} title="Работы не найдены" description="Измените фильтры или импортируйте реестр из Excel" />}
    <p className="sync-note"><CircleCheck size={15} />Строка — одна работа. Серые авто-поля считаются самостоятельно.</p>
  </>;
}

/** Сводка по реестру за год (ТЗ, 6.6). */
export function SummaryView({ data }: { data: Workspace }) {
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const today = dateKey();
  const works = data.projects.map(p => workRecord(p));
  const years = Array.from(new Set(works.map(w => w.year).filter(Boolean))).sort((a, b) => b - a);
  const s = buildSummary(works, data.remarks.map(toRemarkRecord), Number(year), today);

  return <>
    <div className="toolbar">
      <span className="muted">Сводка реестра</span>
      <div className="toolbar-right"><Select label="Год сводки" value={year} onChange={setYear} options={years.map(y => ({ value: String(y), label: String(y) }))} /></div>
    </div>
    <div className="stats-grid">
      <div className="stat-card"><div className="stat-top">Работах в году</div><div className="stat-middle"><strong>{s.total}</strong></div></div>
      <div className="stat-card"><div className="stat-top">С пробелами в данных</div><div className="stat-middle"><strong style={{ color: s.attention.withGaps ? "#e34d55" : "inherit" }}>{s.attention.withGaps}</strong></div></div>
      <div className="stat-card"><div className="stat-top">Просрочено</div><div className="stat-middle"><strong style={{ color: s.attention.overdue ? "#e34d55" : "inherit" }}>{s.attention.overdue}</strong></div></div>
      <div className="stat-card"><div className="stat-top">Открытых замечаний</div><div className="stat-middle"><strong style={{ color: s.attention.withOpenRemarks ? "#eb963e" : "inherit" }}>{s.attention.withOpenRemarks}</strong></div></div>
    </div>
    <div className="summary-grid">
      <section className="chart-card">
        <div className="panel-heading"><h3>Направление × Статус</h3><p>За {s.year} год</p></div>
        <div className="table-card">
          <div className="table-row table-head"><span>Направление</span><span>План</span><span>В работе</span><span>На паузе</span><span>Закрыта</span><span>Всего</span></div>
          {Object.entries(s.byDirection).map(([dir, row]) => <div className="table-row" key={dir}>
            <span className="registry-title">{dir}</span>
            <span>{row["План"]}</span><span>{row["В работе"]}</span><span>{row["На паузе"]}</span><span>{row["Закрыта"]}</span>
            <span><strong>{row["Всего"]}</strong></span>
          </div>)}
        </div>
      </section>
      <section className="chart-card">
        <div className="panel-heading"><h3>Каких данных не хватает</h3><p>Счётчик по графам</p></div>
        {Object.keys(s.missing).length ? Object.entries(s.missing).sort((a, b) => b[1] - a[1]).map(([key, count]) => <div className="summary-bar" key={key}><span>{MISSING_LABELS[key] ?? key}</span><i><b style={{ width: `${(count / Math.max(1, s.total)) * 100}%` }} /></i><strong>{count}</strong></div>) : <p className="muted">Проблем с данными нет</p>}
        <div className="panel-heading" style={{ marginTop: 22 }}><h3>Незакрытые по приоритету</h3></div>
        {Object.entries(s.openByPriority).map(([p, count]) => <div className="summary-bar" key={p}><span>{p}</span><i><b style={{ width: `${(count / Math.max(1, s.total)) * 100}%` }} /></i><strong>{count}</strong></div>)}
        {Object.keys(s.blockers).length > 0 && <>
          <div className="panel-heading" style={{ marginTop: 22 }}><h3>Что мешает</h3></div>
          {Object.entries(s.blockers).map(([b, count]) => <div className="summary-bar" key={b}><span>{b}</span><i><b style={{ width: `${(count / Math.max(1, s.total)) * 100}%` }} /></i><strong>{count}</strong></div>)}
        </>}
      </section>
    </div>
  </>;
}

const MISSING_LABELS: Record<string, string> = {
  year: "Год", direction: "Направление", responsible: "Ответственный", status: "Статус",
  needTests: "Нужны ли испытания", dueDate: "Плановый срок", startDate: "Дата начала",
  endDate: "Дата окончания", testsDate: "Дата испытаний", result: "Результат",
  decision: "Решение", blocker: "Что мешает",
};

/** Замечания по работам (ТЗ, 6.3). */
export function RemarksView({ data, onRefresh, onNotify }: { data: Workspace; onRefresh: () => Promise<void>; onNotify: Notify }) {
  const [filter, setFilter] = useState<"open" | "all">("open");
  const remarks = data.remarks.filter(r => filter === "open" ? !r.resolvedDate : true);
  const projectTitle = (id: string) => data.projects.find(p => p.id === id)?.title ?? "—";

  async function close(r: Remark) {
    try { await api(`remarks/${r.id}`, "PATCH", { resolvedDate: dateKey() }); await onRefresh(); onNotify("Замечание устранено"); }
    catch (e) { onNotify((e as Error).message, true); }
  }
  async function remove(r: Remark) {
    if (!confirm(`Удалить замечание?`)) return;
    try { await api(`remarks/${r.id}`, "DELETE"); await onRefresh(); onNotify("Замечание удалено"); }
    catch (e) { onNotify((e as Error).message, true); }
  }

  return <>
    <div className="toolbar">
      <div className="section-tabs" style={{ margin: 0, borderBottom: "0" }}>
        <button className={filter === "open" ? "active" : ""} onClick={() => setFilter("open")}>Открытые <span>{data.remarks.filter(r => !r.resolvedDate).length}</span></button>
        <button className={filter === "all" ? "active" : ""} onClick={() => setFilter("all")}>Все <span>{data.remarks.length}</span></button>
      </div>
    </div>
    <div className="table-card">
      <div className="table-row table-head"><span>№</span><span>Работа</span><span>Замечание</span><span>Дата</span><span>Устранить до</span><span>Состояние</span><span>Действия</span></div>
      {remarks.map((r, i) => <div className="table-row" key={r.id}>
        <span className="registry-number">{i + 1}</span>
        <span className="registry-title">{projectTitle(r.projectId)}</span>
        <span className="registry-title"><strong>{r.text}</strong></span>
        <span>{r.createdDate || "—"}</span>
        <span>{r.dueDate ? formatDate(r.dueDate, true) : "—"}</span>
        <span>{r.resolvedDate ? <span className="deadline ok"><CircleCheck size={12} />Устранено {r.resolvedDate}</span> : <span className="deadline overdue"><CircleAlert size={12} />Открыто</span>}</span>
        <span className="document-actions">
          {!r.resolvedDate && <button className="icon-button" aria-label="Устранить" onClick={() => close(r)}><CircleCheck size={16} /></button>}
          <button className="icon-button danger" aria-label="Удалить" onClick={() => remove(r)}><Trash2 size={15} /></button>
        </span>
      </div>)}
    </div>
    {!remarks.length && <Empty icon={<CircleAlert size={30} />} title="Замечаний нет" description={filter === "open" ? "Все замечания устранены" : "Замечания ещё не добавлены"} />}
  </>;
}

/** Доработки и патчи (ТЗ, 6.4). */
type ImprovementItem = { raw: Improvement; state: ImprovementState };
export function ImprovementsView({ data, onOpenProject, onRefresh, onNotify }: { data: Workspace; onOpenProject: (id: string) => void; onRefresh: () => Promise<void>; onNotify: Notify }) {
  const [filter, setFilter] = useState<"all" | "check" | "decide" | "pending" | "done" | "rejected">("all");
  const list: ImprovementItem[] = data.improvements.map(i => ({ raw: i, state: improvementState(toImprovementRecord(i)) }));
  const filtered = list.filter(i => filter === "all" || i.state === filter);

  async function setVerified(i: Improvement, verified: boolean) {
    try { await api(`improvements/${i.id}`, "PATCH", { verified }); await onRefresh(); }
    catch (e) { onNotify((e as Error).message, true); }
  }
  async function setRevision(i: Improvement, value: string) {
    try { await api(`improvements/${i.id}`, "PATCH", { toRevision: value }); await onRefresh(); }
    catch (e) { onNotify((e as Error).message, true); }
  }
  async function setDone(i: Improvement) {
    try { await api(`improvements/${i.id}`, "PATCH", { revisionDone: dateKey() }); await onRefresh(); onNotify("Доработка внесена в ревизию"); }
    catch (e) { onNotify((e as Error).message, true); }
  }

  return <>
    <div className="toolbar">
      <div className="section-tabs" style={{ margin: 0, borderBottom: "0", flexWrap: "wrap" }}>
        {(["all", "check", "decide", "pending", "done", "rejected"] as const).map(f => <button key={f} className={filter === f ? "active" : ""} onClick={() => setFilter(f)}>{f === "all" ? "Все" : IMPROVEMENT_STATES[f]} <span>{f === "all" ? data.improvements.length : list.filter(i => i.state === f).length}</span></button>)}
      </div>
    </div>
    <div className="table-card">
      <div className="table-row table-head"><span>Изделие</span><span>Что изменили</span><span>Почему</span><span>Проверено</span><span>В ревизию</span><span>Состояние</span><span>Действия</span></div>
      {filtered.map(i => <div className="table-row" key={i.raw.id}>
        <span className="registry-title">{i.raw.model}{i.raw.projectId && <small>· {data.projects.find(p => p.id === i.raw.projectId)?.title}</small>}</span>
        <span className="registry-title"><strong>{i.raw.change}</strong></span>
        <span className="muted-cell">{i.raw.reason || "—"}</span>
        <span>{i.raw.verified ? <span className="deadline ok"><CircleCheck size={12} />Да</span> : <button className="text-button" onClick={() => setVerified(i.raw, true)}>Проверить</button>}</span>
        <span>
          {i.raw.toRevision ? i.raw.toRevision : <Select label="Решение по ревизии" value="" onChange={v => setRevision(i.raw, v)} options={[{ value: "Да", label: "Да" }, { value: "Нет", label: "Нет" }]} />}
        </span>
        <span>{IMPROVEMENT_STATES[i.state]}</span>
        <span className="document-actions">
          {i.state === "pending" && <button className="icon-button" aria-label="Внести в ревизию" onClick={() => setDone(i.raw)}><Wrench size={16} /></button>}
          <button className="icon-button" aria-label="Открыть работу" onClick={() => i.raw.projectId && onOpenProject(i.raw.projectId)}><FlaskConical size={15} /></button>
        </span>
      </div>)}
    </div>
    {!filtered.length && <Empty icon={<Wrench size={30} />} title="Доработок нет" description="Добавьте доработку или измените фильтр состояния" />}
  </>;
}

/** Замеры испытаний (ТЗ, 6.5). */
export function TestsView({ data, onOpenProject }: { data: Workspace; onOpenProject: (id: string) => void }) {
  const runs = data.testRuns;
  return <>
    <div className="toolbar"><span className="muted">Замеров: {runs.length}</span></div>
    <div className="table-card">
      <div className="table-row table-head"><span>Дата</span><span>Работа</span><span>Место</span><span>Двигатель / Винт</span><span>Обороты</span><span>Тяга</span><span>Скорость</span><span>Результат</span><span>Вывод</span></div>
      {runs.map(r => <div className="table-row" key={r.id}>
        <span>{r.date}</span>
        <span className="registry-title"><button onClick={() => onOpenProject(r.projectId)}>{data.projects.find(p => p.id === r.projectId)?.title ?? "—"}</button></span>
        <span>{r.place || "—"}</span>
        <span className="muted-cell">{[r.engine, r.propeller].filter(Boolean).join(" / ") || "—"}</span>
        <span>{r.rpm || "—"}</span>
        <span>{r.thrust || "—"}</span>
        <span>{r.speed || "—"}</span>
        <span>{r.temperature || "—"}</span>
        <span>{r.verdict || "—"}</span>
        <span>{r.comment && <small className="muted-cell">{r.comment}</small>}</span>
      </div>)}
    </div>
    {!runs.length && <Empty icon={<FlaskConical size={30} />} title="Замеров нет" description="Замеры добавляются к работе в разделе реестра" />}
  </>;
}

/** Личный список «Мастеру»/«Конструкторам»: незакрытые и с пробелами (ТЗ, 6.2). */
export function MyWorksView({ data, onOpen }: { data: Workspace; onOpen: (p: Project) => void }) {
  const today = dateKey();
  const works = data.projects.map(p => workRecord(p)).filter(w => w.responsibleId === "m1" && w.status !== "Закрыта" && w.status !== "Отменена")
    .sort(compareWorks);
  const urgent = works.filter(w => deadlineState(w, today) !== "ok");
  return <>
    <div className="panel-heading"><h3><CircleDot size={15} />Незакрытые работы</h3><span>{works.length}</span></div>
    {urgent.length > 0 && <>
      <div className="panel-heading" style={{ marginTop: 16 }}><h3><AlertTriangle size={15} />Срочно</h3></div>
      {urgent.map(w => {
        const project = data.projects.find(p => p.id === w.id);
        return <button className="overview-row" key={w.id} onClick={() => project && onOpen(project)}>
          <div><strong>№{w.workNumber} {w.title}</strong><small>{statusBadge(w.status)} · {missingFields(w).length ? `пробелы: ${missingFields(w).join(", ")}` : "заполнена"}</small></div>
          <span className="overdue">{deadlineState(w, today) === "overdue" ? "Просрочено" : "14 дней"}</span>
        </button>;
      })}
    </>}
    {works.map(w => {
      const project = data.projects.find(p => p.id === w.id);
      if (urgent.some(u => u.id === w.id)) return null;
      return <button className="overview-row" key={w.id} onClick={() => project && onOpen(project)}>
        <div><strong>№{w.workNumber} {w.title}</strong><small>{w.direction || "—"} · {formatDate(w.dueDate, true)}</small></div>
        <span>{priorityTag(w.priority)}</span>
      </button>;
    })}
    {!works.length && <p className="muted overview-empty">Открытых работ нет</p>}
  </>;
}

export { PRIORITIES };
