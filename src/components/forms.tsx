"use client";
import { useState, type FormEvent } from "react";
import { Plus, FolderPlus, CheckSquare, Users, LoaderCircle, Flag, ImagePlus, Trash2 } from "lucide-react";
import { Modal, Avatar, ProjectImage } from "@/components/ui";
import { activeMembers, inDays, ME, TASK_STATUS, type Workspace, type Project, type Task, type Template, type Member } from "@/lib/types";
import { WORK_STATUSES, PRIORITIES, DIRECTIONS, BLOCKERS, DECISIONS, REVISION_CHOICES, normalizeWorkStatus, normalizePriority } from "@/lib/registry";

type Submit = (values: Record<string, unknown>, id?: string) => Promise<void>;

/** Уменьшает фото перед сохранением, чтобы база не разрасталась. */
async function resizeImage(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 900 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d")!;
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.85);
}

function useSubmit(action: () => Promise<void>) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try { await action(); } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  return { busy, error, setError, submit };
}

export function ProjectForm({ data, onClose, onSubmit, project, template }: { data: Workspace; onClose: () => void; onSubmit: Submit; project?: Project; template?: Template }) {
  const [title, setTitle] = useState(project?.title || template?.title || "");
  const [description, setDescription] = useState(project?.description || template?.description || "");
  const [category, setCategory] = useState(project?.category || template?.category || "Новая разработка");
  const [factoryNumber, setFactoryNumber] = useState(project?.factoryNumber || "");
  const [status, setStatus] = useState(project?.status || "План");
  const [dueDate, setDueDate] = useState(project?.dueDate || inDays(30));
  const [priority, setPriority] = useState(project?.priority || "Обычная");
  const [memberIds, setMemberIds] = useState(project?.memberIds || [ME]);
  const [image, setImage] = useState(project?.image || "");
  const [imageChanged, setImageChanged] = useState(false);
  // Поля реестра (ТЗ, 4.1).
  const [year, setYear] = useState(String(project?.year || new Date().getFullYear()));
  const [direction, setDirection] = useState(project?.direction || "");
  const [revision, setRevision] = useState(project?.revision || "");
  const [customer, setCustomer] = useState(project?.customer || "");
  const [blocker, setBlocker] = useState(project?.blocker || "");
  const [missing, setMissing] = useState(project?.missing || "");
  const [task, setTask] = useState(project?.task || "");
  const [note, setNote] = useState(project?.note || "");
  const [docFolder, setDocFolder] = useState(project?.docFolder || "");
  const [kbStart, setKbStart] = useState(project?.kbStart || "");
  const [kbEnd, setKbEnd] = useState(project?.kbEnd || "");
  const [assemblyStart, setAssemblyStart] = useState(project?.assemblyStart || "");
  const [assemblyEnd, setAssemblyEnd] = useState(project?.assemblyEnd || "");
  const [needTests, setNeedTests] = useState(project?.needTests || "");
  const [testsStart, setTestsStart] = useState(project?.testsStart || "");
  const [testsEnd, setTestsEnd] = useState(project?.testsEnd || "");
  const [result, setResult] = useState(project?.result || "");
  const [decision, setDecision] = useState(project?.decision || "");
  const { busy, error, setError, submit } = useSubmit(() => onSubmit({
    title, description, category, factoryNumber, status, dueDate, priority, memberIds,
    ...(imageChanged ? { image } : {}),
    ...(template && !project ? { taskTitles: template.taskTitles } : {}),
    year: Number(year) || 0, direction, revision, customer, blocker, missing, task, note, docFolder,
    kbStart, kbEnd, assemblyStart, assemblyEnd, needTests, testsStart, testsEnd, result, decision,
  }, project?.id));

  async function chooseImage(file?: File) {
    if (!file) return;
    try { setImage(await resizeImage(file)); setImageChanged(true); setError(""); }
    catch { setError("Не удалось прочитать изображение. Выберите файл JPG или PNG."); }
  }

  return <Modal title={project ? "Редактировать проект" : "Новый проект"} subtitle={template ? `По шаблону «${template.title}»` : "Объедините задачи и команду в одном проекте"} onClose={onClose}><form onSubmit={submit}><div className="modal-body form-stack">
    <div className="form-icon blue"><FolderPlus size={26} /></div>
    <label>Название проекта <span>*</span><input autoFocus required maxLength={120} placeholder="Например, Модернизация C750 СВП" value={title} onChange={e => setTitle(e.target.value)} /></label>
    <label>Описание<textarea rows={3} placeholder="Цель проекта и основные задачи" value={description} onChange={e => setDescription(e.target.value)} /></label>
    <div className="photo-field"><div className="photo-preview"><ProjectImage src={image} title="Фото проекта" /></div><div><strong>Фото проекта</strong><div><label className="button secondary small"><ImagePlus size={14} />{image ? "Заменить" : "Загрузить"}<input type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={e => void chooseImage(e.target.files?.[0])} /></label>{image && <button type="button" className="text-button" onClick={() => { setImage(""); setImageChanged(true); }}>Убрать</button>}</div></div></div>
    <div className="form-row"><label>Категория<select value={category} onChange={e => setCategory(e.target.value)}>{["Новая разработка", "Модернизация", "Разработка", "Ремонт", "Автоматизация", "Диагностика", "Испытания", "Производство", "Контроль качества"].map(c => <option key={c}>{c}</option>)}</select></label><label>Заводской номер<input placeholder="2037" value={factoryNumber} onChange={e => setFactoryNumber(e.target.value)} /></label></div>
    <div className="form-row"><label>Срок выполнения<input type="date" required value={dueDate} onChange={e => setDueDate(e.target.value)} /></label><label>Статус<select value={status} onChange={e => setStatus(normalizeWorkStatus(e.target.value))}>{WORK_STATUSES.map(s => <option key={s}>{s}</option>)}</select></label></div>
    <div className="form-row"><label>Год<input type="number" min={2020} max={2100} value={year} onChange={e => setYear(e.target.value)} /></label><label>Направление<select value={direction} onChange={e => setDirection(e.target.value)}><option value="">— не указано —</option>{DIRECTIONS.map(d => <option key={d}>{d}</option>)}</select></label></div>
    <div className="form-row"><label>Ревизия<select value={revision} onChange={e => setRevision(e.target.value)}><option value="">— не указано —</option>{REVISION_CHOICES.map(r => <option key={r}>{r}</option>)}</select></label><label>Приоритет<select value={priority} onChange={e => setPriority(normalizePriority(e.target.value))}>{PRIORITIES.map(p => <option key={p}>{p}</option>)}</select></label></div>
    <div className="form-row"><label>Заказчик или основание<input value={customer} onChange={e => setCustomer(e.target.value)} placeholder="Контракт, Заявка..." /></label><label>Что сделать<input value={task} onChange={e => setTask(e.target.value)} placeholder="Кратко: цель работы" /></label></div>
    <div className="form-row"><label>Что мешает<select value={blocker} onChange={e => setBlocker(e.target.value)}><option value="">— не мешает —</option>{BLOCKERS.map(b => <option key={b}>{b}</option>)}</select></label><label>Чего не хватает<input value={missing} onChange={e => setMissing(e.target.value)} placeholder="Материалы, чертежи..." /></label></div>
    <div className="form-row"><label>КБ: начало<input type="date" value={kbStart} onChange={e => setKbStart(e.target.value)} /></label><label>КБ: конец<input type="date" value={kbEnd} onChange={e => setKbEnd(e.target.value)} /></label></div>
    <div className="form-row"><label>Сборка: начало<input type="date" value={assemblyStart} onChange={e => setAssemblyStart(e.target.value)} /></label><label>Сборка: конец<input type="date" value={assemblyEnd} onChange={e => setAssemblyEnd(e.target.value)} /></label></div>
    <div className="form-row"><label>Нужны испытания<select value={needTests} onChange={e => setNeedTests(e.target.value)}><option value="">— не указано —</option><option value="Да">Да</option><option value="Нет">Нет</option></select></label><label>Испытания: начало<input type="date" value={testsStart} onChange={e => setTestsStart(e.target.value)} /></label></div>
    <div className="form-row"><label>Испытания: конец<input type="date" value={testsEnd} onChange={e => setTestsEnd(e.target.value)} /></label><label>Результат<input value={result} onChange={e => setResult(e.target.value)} placeholder="Прошло, Есть замечания..." /></label></div>
    <div className="form-row"><label>Решение<select value={decision} onChange={e => setDecision(e.target.value)}><option value="">— не указано —</option>{DECISIONS.map(d => <option key={d}>{d}</option>)}</select></label><label>Папка с документами<input value={docFolder} onChange={e => setDocFolder(e.target.value)} placeholder="ссылка на папку" /></label></div>
    <label>Примечание<textarea rows={2} value={note} onChange={e => setNote(e.target.value)} placeholder="Служебные сведения" /></label>
    <label>Участники проекта</label>
    <div className="member-picker">{activeMembers(data.members).map(m => <button key={m.id} type="button" className={memberIds.includes(m.id) ? "selected" : ""} onClick={() => setMemberIds(ids => ids.includes(m.id) ? ids.filter(id => id !== m.id) : [...ids, m.id])}><Avatar member={m} size={25} />{m.name.split(" ")[0]}{memberIds.includes(m.id) && <span>✓</span>}</button>)}</div>
    <label className="checkbox-label"><input type="checkbox" checked={priority === "Срочно"} onChange={e => setPriority(e.target.checked ? "Срочно" : "Обычная")} /><Flag size={15} />Срочный приоритет</label>
    {template && !project && <div className="form-note">В проект будут добавлены {template.taskTitles.length} задач из шаблона.</div>}
    {error && <p className="form-error">{error}</p>}
  </div><div className="modal-footer"><button type="button" className="button secondary" onClick={onClose}>Отмена</button><button className="button primary" disabled={busy}>{busy ? <LoaderCircle size={17} className="spin" /> : <Plus size={17} />}{project ? "Сохранить изменения" : "Создать проект"}</button></div></form></Modal>;
}

export function TaskForm({ data, onClose, onSubmit, onDelete, projectId, task, date, status: initialStatus }: { data: Workspace; onClose: () => void; onSubmit: Submit; onDelete: (task: Task) => Promise<void>; projectId?: string; task?: Task; date?: string; status?: string }) {
  const openProjects = data.projects.filter(p => !p.archived || p.id === task?.projectId);
  const [title, setTitle] = useState(task?.title || "");
  const [description, setDescription] = useState(task?.description || "");
  const [project, setProject] = useState(task?.projectId || projectId || openProjects[0]?.id || "");
  const [assignee, setAssignee] = useState(task?.assigneeId || ME);
  const [status, setStatus] = useState(task?.status || initialStatus || "todo");
  const [dueDate, setDueDate] = useState(task?.dueDate || date || inDays(7));
  const [priority, setPriority] = useState(task?.priority || "normal");
  const { busy, error, submit } = useSubmit(() => onSubmit({ title, description, projectId: project, assigneeId: assignee, status, dueDate, priority }, task?.id));

  return <Modal title={task ? "Редактировать задачу" : "Новая задача"} subtitle="Поставьте цель и назначьте ответственного" onClose={onClose}><form onSubmit={submit}><div className="modal-body form-stack">
    <div className="form-icon orange"><CheckSquare size={25} /></div>
    {!openProjects.length && <div className="form-note">Сначала создайте проект — задачи всегда относятся к проекту.</div>}
    <label>Название задачи <span>*</span><input autoFocus required value={title} onChange={e => setTitle(e.target.value)} placeholder="Что нужно сделать?" maxLength={200} /></label>
    <label>Проект<select required value={project} onChange={e => setProject(e.target.value)}>{openProjects.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}</select></label>
    <label>Описание<textarea value={description} onChange={e => setDescription(e.target.value)} rows={3} placeholder="Детали задачи и ожидаемый результат" /></label>
    <div className="form-row"><label>Ответственный<select value={assignee} onChange={e => setAssignee(e.target.value)}>{activeMembers(data.members).map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></label><label>Статус<select value={status} onChange={e => setStatus(e.target.value)}>{Object.entries(TASK_STATUS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label></div>
    <div className="form-row"><label>Срок выполнения<input type="date" required value={dueDate} onChange={e => setDueDate(e.target.value)} /></label><label className="checkbox-label checkbox-bottom"><input type="checkbox" checked={priority === "high"} onChange={e => setPriority(e.target.checked ? "high" : "normal")} /><Flag size={15} />Высокий приоритет</label></div>
    {error && <p className="form-error">{error}</p>}
  </div><div className="modal-footer">{task && <button type="button" className="text-button danger footer-left" onClick={() => void onDelete(task)}><Trash2 size={14} />Удалить задачу</button>}<button type="button" className="button secondary" onClick={onClose}>Отмена</button><button className="button primary" disabled={busy || !openProjects.length}>{busy ? <LoaderCircle size={17} className="spin" /> : <Plus size={17} />}{task ? "Сохранить" : "Создать задачу"}</button></div></form></Modal>;
}

export function MemberForm({ member, onClose, onSubmit }: { member?: Member; onClose: () => void; onSubmit: Submit }) {
  const [name, setName] = useState(member?.name || "");
  const [email, setEmail] = useState(member?.email || "");
  const [role, setRole] = useState(member?.role || "");
  const { busy, error, submit } = useSubmit(() => onSubmit({ name, email, role }, member?.id));
  return <Modal title={member ? "Профиль сотрудника" : "Добавить сотрудника"} subtitle={member ? "Изменения увидят все разделы приложения" : "Добавьте коллегу в рабочее пространство отдела"} onClose={onClose}><form onSubmit={submit}><div className="modal-body form-stack">
    <div className="form-icon blue"><Users size={26} /></div>
    <label>Имя и фамилия <span>*</span><input required autoFocus value={name} onChange={e => setName(e.target.value)} placeholder="Иван Иванов" /></label>
    <label>Рабочая почта <span>*</span><input required type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="ivan@example.com" /></label>
    <label>Должность<input value={role} onChange={e => setRole(e.target.value)} placeholder="Инженер-конструктор" /></label>
    {!member && <div className="form-note">Сотрудника можно будет назначать ответственным за задачи. Приглашение по почте не отправляется.</div>}
    {error && <p className="form-error">{error}</p>}
  </div><div className="modal-footer"><button type="button" className="button secondary" onClick={onClose}>Отмена</button><button className="button primary" disabled={busy}>{busy ? <LoaderCircle size={17} className="spin" /> : <Users size={17} />}{member ? "Сохранить" : "Добавить в команду"}</button></div></form></Modal>;
}
