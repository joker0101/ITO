"use client";
import { useCallback, useEffect, useState } from "react";
import { Plus, Search, ArrowDownWideNarrow, LayoutGrid, List, ChevronLeft, ChevronRight, CloudCheck, X, FolderKanban, Check, Download, Copy, ExternalLink, Bell, Building2, Code2, HelpCircle, Database, Trash2, MonitorDown, CheckSquare, CalendarClock, Upload } from "lucide-react";
import { Sidebar } from "@/components/sidebar";
import { Header } from "@/components/header";
import { Stats } from "@/components/stats";
import { ProjectCard } from "@/components/project-card";
import { ActivityPanel } from "@/components/activity-panel";
import { ProjectForm, TaskForm, MemberForm } from "@/components/forms";
import { ProjectDetail } from "@/components/project-detail";
import { TasksView, CalendarView, AnalyticsView, TeamView, DocumentsView, TemplatesView } from "@/components/views";
import { RegistryView, SummaryView, RemarksView, ImprovementsView, TestsView } from "@/components/registry-views";
import { AvatarStack, Modal, Select, Empty, Toast, StatusBadge } from "@/components/ui";
import { api, refreshWorkspace } from "@/lib/client";
import { ME, TASK_STATUS, activeMembers, daysUntil, formatDate, type Workspace, type Project, type Task, type Template, type View, type Member } from "@/lib/types";

export type Install = { downloadUrl: string | null; downloadSize: string; embedded: boolean };
type ModalName = "project" | "task" | "member" | "help" | "settings" | "activity" | "run" | "import" | null;

const viewInfo: Record<View, { title: string; subtitle: string }> = {
  projects: { title: "Проекты", subtitle: "Все проекты отдела в одном месте. От идеи до результата." },
  overview: { title: "Обзор", subtitle: "" },
  registry: { title: "Реестр работ", subtitle: "Одна строка — одна работа. Авто-поле «Не заполнено» и контроль срока считаются самостоятельно." },
  summary: { title: "Сводка", subtitle: "Цифры по реестру за выбранный год: пробелы, просрочки, замечания." },
  remarks: { title: "Замечания", subtitle: "Замечания по работам. Открыто, пока не стоит дата устранения." },
  improvements: { title: "Доработки", subtitle: "Патчи и доработки с состоянием: проверка, решение, внесение в ревизию." },
  tests: { title: "Испытания", subtitle: "Замеры на стенде, на воде и в цехе — с выводом по протоколу." },
  tasks: { title: "Мои задачи", subtitle: "Планируйте работу, расставляйте приоритеты и двигайтесь вперёд." },
  calendar: { title: "Календарь", subtitle: "Сроки проектов и задач — под вашим контролем." },
  analytics: { title: "Эффективность", subtitle: "Аналитика по задачам вашей команды." },
  team: { title: "Сотрудники", subtitle: "Люди, которые делают большие проекты возможными." },
  documents: { title: "Документы", subtitle: "Вся проектная документация в одном месте." },
  templates: { title: "Шаблоны", subtitle: "Экономьте время на рутине. Начните с готового решения." },
};

export function WorkspaceApp({ initialData, install }: { initialData: Workspace; install: Install }) {
  const [data, setData] = useState(initialData);
  const [view, setView] = useState<View>("projects");
  const [tab, setTab] = useState("all");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [memberFilter, setMemberFilter] = useState("all");
  const [sort, setSort] = useState("default");
  const [layout, setLayout] = useState("grid");
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState<ModalName>(null);
  const [editProject, setEditProject] = useState<Project>();
  const [editTask, setEditTask] = useState<Task>();
  const [editMember, setEditMember] = useState<Member>();
  const [template, setTemplate] = useState<Template>();
  const [taskDefaults, setTaskDefaults] = useState<{ projectId?: string; date?: string; status?: string }>({});
  const [selectedProject, setSelectedProject] = useState<string | null>(null);
  const [deleteProject, setDeleteProject] = useState<Project | null>(null);
  const [toast, setToast] = useState<{ message: string; error: boolean } | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState("general");
  const [department, setDepartment] = useState("Отдел ИТО");
  const [notifications, setNotifications] = useState(true);
  const [greeting, setGreeting] = useState("Здравствуйте");

  useEffect(() => {
    const saved = localStorage.getItem("sever-layout");
    if (saved === "list" || saved === "grid") setLayout(saved);
    const dep = localStorage.getItem("sever-department");
    if (dep) setDepartment(dep);
    const n = localStorage.getItem("sever-notifications");
    if (n) setNotifications(n === "true");
    const hour = new Date().getHours();
    setGreeting(hour < 5 ? "Доброй ночи" : hour < 12 ? "Доброе утро" : hour < 18 ? "Добрый день" : "Добрый вечер");
  }, []);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  const notify = useCallback((message: string, error = false) => setToast({ message, error }), []);
  const refresh = useCallback(async () => { setData(await refreshWorkspace()); }, []);
  const closeModal = useCallback(() => setModal(null), []);

  const me = data.members.find(m => m.id === ME) ?? data.members[0];
  const team = activeMembers(data.members);
  const activeProjects = data.projects.filter(p => !p.archived);
  const project = data.projects.find(p => p.id === selectedProject);

  function navigate(v: View) { setView(v); setSearch(""); setPage(1); }
  function openProject(p: Project) { setSelectedProject(p.id); }
  function openProjectId(id: string) { const p = data.projects.find(p => p.id === id); if (p) openProject(p); }
  function newProject() { setEditProject(undefined); setTemplate(undefined); setModal("project"); }
  function newTask(defaults: { projectId?: string; date?: string; status?: string } = {}) { setEditTask(undefined); setTaskDefaults(defaults); setModal("task"); }
  function openTask(task: Task) { setEditTask(task); setTaskDefaults({}); setModal("task"); }
  function openTaskId(id: string) { const t = data.tasks.find(t => t.id === id); if (t) openTask(t); }
  function openMember(member?: Member) { setEditMember(member); setModal("member"); }

  /** Запрос к API с обновлением данных и уведомлением. */
  async function run(action: () => Promise<unknown>, success: string) {
    try {
      await action();
      await refresh();
      notify(success);
      return true;
    } catch (e) {
      notify((e as Error).message, true);
      return false;
    }
  }
  async function saveProject(values: Record<string, unknown>, id?: string) {
    await api(id ? `projects/${id}` : "projects", id ? "PATCH" : "POST", values);
    await refresh();
    setModal(null);
    notify(id ? "Проект обновлён" : "Проект создан. Можно приступать к работе!");
  }
  async function saveTask(values: Record<string, unknown>, id?: string) {
    await api(id ? `tasks/${id}` : "tasks", id ? "PATCH" : "POST", values);
    await refresh();
    setModal(null);
    notify(id ? "Задача обновлена" : "Задача создана");
  }
  async function saveMember(values: Record<string, unknown>, id?: string) {
    await api(id ? `members/${id}` : "members", id ? "PATCH" : "POST", values);
    await refresh();
    setModal(null);
    notify(id ? "Профиль сохранён" : "Сотрудник добавлен в команду");
  }
  async function removeTask(task: Task) {
    if (!confirm(`Удалить задачу «${task.title}»?`)) return;
    if (await run(() => api(`tasks/${task.id}`, "DELETE"), "Задача удалена")) setModal(null);
  }
  const changeTask = (id: string, value: string) => void run(() => api(`tasks/${id}`, "PATCH", { status: value }), value === "done" ? "Задача выполнена!" : "Статус задачи обновлён");
  const favorite = (p: Project) => void run(() => api(`projects/${p.id}`, "PATCH", { favorite: !p.favorite }), p.favorite ? "Проект убран из избранного" : "Проект добавлен в избранное");
  const archive = (p: Project) => void run(() => api(`projects/${p.id}`, "PATCH", { archived: !p.archived }), p.archived ? "Проект восстановлен" : "Проект перемещён в архив");

  async function upload(file: File, projectId?: string) {
    if (file.size > 5 * 1024 * 1024) { notify("Максимальный размер файла — 5 МБ", true); return; }
    await run(async () => {
      const content = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = () => reject(new Error("Не удалось прочитать файл"));
        reader.readAsDataURL(file);
      });
      const size = file.size > 1024 * 1024 ? `${(file.size / 1024 / 1024).toFixed(1)} МБ` : `${Math.max(1, Math.round(file.size / 1024))} КБ`;
      await api("documents", "POST", { name: file.name, kind: file.name.split(".").pop()?.toUpperCase() || "FILE", size, content, projectId });
    }, "Файл загружен");
  }
  async function resetData() {
    if (!confirm("Удалить все проекты, задачи, документы и сотрудников (кроме вашего профиля)? Отменить это действие нельзя.")) return;
    if (await run(() => api("reset", "POST", { confirm: true }), "Рабочее пространство очищено")) { setModal(null); navigate("projects"); }
  }
  function exportData() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "sever-workspace.json";
    a.click();
    URL.revokeObjectURL(url);
    notify("Данные экспортированы");
  }

  async function importExcel(file: File) {
    try {
      const form = new FormData();
      form.append("file", file);
      const response = await fetch("/api/import", { method: "POST", body: form });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Не удалось импортировать");
      await refresh();
      notify(`Импортировано работ: ${result.imported}`);
    } catch (e) {
      notify((e as Error).message, true);
    }
  }

  const projectList = data.projects
    .filter(p => (tab === "archive" ? p.archived : !p.archived)
      && (tab !== "mine" || p.memberIds.includes(ME))
      && (tab !== "favorites" || p.favorite)
      && (status === "all" || p.status === status)
      && (memberFilter === "all" || p.memberIds.includes(memberFilter))
      && `${p.title} ${p.description} ${p.code} ${p.factoryNumber}`.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => sort === "due" ? a.dueDate.localeCompare(b.dueDate) : sort === "name" ? a.title.localeCompare(b.title, "ru") : sort === "progress" ? b.progress - a.progress : 0);
  const pages = Math.max(1, Math.ceil(projectList.length / 4));
  const currentPage = Math.min(page, pages);
  const visibleProjects = projectList.slice((currentPage - 1) * 4, currentPage * 4);
  const tabItems = [
    { id: "all", label: "Все проекты", count: activeProjects.length },
    { id: "mine", label: "Мои проекты", count: activeProjects.filter(p => p.memberIds.includes(ME)).length },
    { id: "favorites", label: "Избранные", count: activeProjects.filter(p => p.favorite).length },
    { id: "archive", label: "Архив", count: data.projects.length - activeProjects.length },
  ];

  const activeIds = new Set(activeProjects.map(p => p.id));
  const myTasks = data.tasks.filter(t => t.assigneeId === ME && t.status !== "done" && activeIds.has(t.projectId)).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const deadlines = activeProjects.filter(p => p.status !== "completed").sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  const primary = view === "tasks" || view === "calendar" ? { label: "Создать задачу", action: () => newTask(), icon: <Plus size={18} /> }
    : view === "team" ? { label: "Добавить сотрудника", action: () => openMember(), icon: <Plus size={18} /> }
    : view === "analytics" ? { label: "Экспорт данных", action: exportData, icon: <Download size={17} /> }
    : view === "documents" ? null
    : { label: "Создать проект", action: newProject, icon: <Plus size={18} /> };
  const subtitle = view === "overview" ? `${greeting}, ${me?.name.split(" ")[0]}! Вот что происходит в вашем отделе.` : viewInfo[view].subtitle;
  const showDashboard = view === "projects" || view === "overview";

  return <div className="app-shell">
    <Sidebar view={view} onView={navigate} member={me} projectCount={activeProjects.length} taskCount={myTasks.length} onHelp={() => setModal("help")} onSettings={() => setModal("settings")} onInvite={() => openMember()} mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} department={department} onRun={() => setModal("run")} />
    <div className="main-shell">
      <Header data={data} view={view} onProject={openProject} onTask={openTaskId} onHelp={() => setModal("help")} onSettings={() => setModal("settings")} onMenu={() => setMobileOpen(true)} onView={navigate} department={department} notificationsEnabled={notifications} />
      <main className="main-content">
        <div className="page-heading">
          <div><div className="title-line"><h1>{viewInfo[view].title}</h1>{view === "projects" && <span className="title-count">{activeProjects.length}</span>}</div><p>{subtitle}</p></div>
          <div className="page-heading-actions">
            {showDashboard && install.downloadUrl && <button className="button secondary download-button" onClick={() => setModal("run")}><MonitorDown size={16} />Скачать для ПК</button>}
            {showDashboard && !install.downloadUrl && <button className="heading-team" onClick={() => navigate("team")}><AvatarStack members={team} max={3} size={29} /><span>Команда отдела</span></button>}
            {primary && <button className="button primary" onClick={primary.action}>{primary.icon}{primary.label}</button>}
          </div>
        </div>

        {view === "projects" && <>
          <div className="section-tabs"><div>{tabItems.map(t => <button key={t.id} className={tab === t.id ? "active" : ""} onClick={() => { setTab(t.id); setPage(1); }}>{t.label}<span>{t.count}</span></button>)}</div></div>
          <Stats data={data} />
          <div className="toolbar">
            <div className="search-field"><Search size={17} /><input placeholder="Поиск по проектам..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />{search && <button onClick={() => setSearch("")} aria-label="Очистить поиск"><X size={14} /></button>}</div>
            <Select value={status} label="Статус проекта" onChange={v => { setStatus(v); setPage(1); }} options={[{ value: "all", label: "Все статусы" }, { value: "active", label: "В работе" }, { value: "completed", label: "Завершён" }, { value: "planned", label: "Планирование" }, { value: "paused", label: "Приостановлен" }]} />
            <Select value={memberFilter} label="Участник проекта" onChange={v => { setMemberFilter(v); setPage(1); }} options={[{ value: "all", label: "Все участники" }, ...team.map(m => ({ value: m.id, label: m.name }))]} />
            <div className="toolbar-right">
              <div className="sort-control"><ArrowDownWideNarrow size={16} /><Select value={sort} label="Сортировка проектов" onChange={setSort} options={[{ value: "default", label: "Сначала новые" }, { value: "due", label: "По сроку" }, { value: "name", label: "По названию" }, { value: "progress", label: "По прогрессу" }]} /></div>
              <div className="view-switch">
                <button className={layout === "grid" ? "active" : ""} onClick={() => { setLayout("grid"); localStorage.setItem("sever-layout", "grid"); }} aria-label="Карточки"><LayoutGrid size={17} /></button>
                <button className={layout === "list" ? "active" : ""} onClick={() => { setLayout("list"); localStorage.setItem("sever-layout", "list"); }} aria-label="Список"><List size={18} /></button>
              </div>
            </div>
          </div>
        </>}
        {view === "overview" && <Stats data={data} />}

        {showDashboard && <div className="projects-layout">
          <div className="projects-area">
            {view === "projects" ? <>
              <div className={`project-grid ${layout === "list" ? "list-layout" : ""}`}>{visibleProjects.map(p => <ProjectCard key={p.id} project={p} data={data} onOpen={openProject} onFavorite={favorite} onArchive={archive} onDelete={setDeleteProject} />)}</div>
              {!visibleProjects.length && <Empty icon={<FolderKanban size={32} />} title={data.projects.length ? "Проекты не найдены" : "Пока нет проектов"} description={data.projects.length ? "Попробуйте изменить фильтры или создайте новый проект" : "Создайте первый проект — вручную или из шаблона"} action={<button className="button primary" onClick={newProject}><Plus size={16} />Создать проект</button>} />}
              <div className="projects-pagination">
                <span>Показано <strong>{visibleProjects.length ? (currentPage - 1) * 4 + 1 : 0}–{Math.min(currentPage * 4, projectList.length)}</strong> из <strong>{projectList.length}</strong> проектов</span>
                <div><button className="icon-button" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)} aria-label="Предыдущая страница"><ChevronLeft size={16} /></button>{Array.from({ length: pages }, (_, i) => <button className={currentPage === i + 1 ? "active" : ""} key={i} onClick={() => setPage(i + 1)}>{i + 1}</button>)}<button className="icon-button" disabled={currentPage === pages} onClick={() => setPage(currentPage + 1)} aria-label="Следующая страница"><ChevronRight size={16} /></button></div>
              </div>
              <div className="sync-note"><CloudCheck size={15} />Все изменения сохраняются в базе данных</div>
            </> : <div className="overview-grid">
              <section className="overview-card">
                <div className="panel-heading"><h3><CheckSquare size={15} />Мои открытые задачи <span>{myTasks.length}</span></h3><button className="text-button" onClick={() => navigate("tasks")}>Все задачи</button></div>
                {myTasks.slice(0, 6).map(t => <button className="overview-row" key={t.id} onClick={() => openTask(t)}><div><strong>{t.title}</strong><small>{data.projects.find(p => p.id === t.projectId)?.title} · {TASK_STATUS[t.status]}</small></div><span className={daysUntil(t.dueDate) < 0 ? "overdue" : ""}>{formatDate(t.dueDate, true)}</span></button>)}
                {!myTasks.length && <p className="muted overview-empty">Открытых задач нет</p>}
              </section>
              <section className="overview-card">
                <div className="panel-heading"><h3><CalendarClock size={15} />Ближайшие сроки</h3><button className="text-button" onClick={() => navigate("calendar")}>Календарь</button></div>
                {deadlines.slice(0, 6).map(p => <button className="overview-row" key={p.id} onClick={() => openProject(p)}><div><strong>{p.title}</strong><small><StatusBadge status={p.status} />{p.progress}%</small></div><span className={daysUntil(p.dueDate) < 0 ? "overdue" : ""}>{formatDate(p.dueDate, true)}</span></button>)}
                {!deadlines.length && <p className="muted overview-empty">Незавершённых проектов нет</p>}
              </section>
            </div>}
          </div>
          <ActivityPanel data={data} onInvite={() => openMember()} onTeam={() => navigate("team")} onProject={openProjectId} onActivity={() => setModal("activity")} />
        </div>}

        {view === "tasks" && <TasksView data={data} onCreate={value => newTask({ status: value })} onEdit={openTask} onStatus={changeTask} />}
        {view === "calendar" && <CalendarView data={data} onCreate={date => newTask({ date })} onProject={openProjectId} onTask={openTask} />}
        {view === "analytics" && <AnalyticsView data={data} onNotify={notify} />}
        {view === "team" && <TeamView data={data} onEdit={openMember} onRefresh={refresh} onNotify={notify} />}
        {view === "documents" && <DocumentsView data={data} onUpload={upload} onRefresh={refresh} onNotify={notify} />}
        {view === "templates" && <TemplatesView data={data} onUse={t => { setTemplate(t); setEditProject(undefined); setModal("project"); }} />}
        {view === "registry" && <RegistryView data={data} onOpen={openProject} onRefresh={refresh} onNotify={notify} onImport={() => setModal("import")} />}
        {view === "summary" && <SummaryView data={data} />}
        {view === "remarks" && <RemarksView data={data} onRefresh={refresh} onNotify={notify} />}
        {view === "improvements" && <ImprovementsView data={data} onOpenProject={openProjectId} onRefresh={refresh} onNotify={notify} />}
        {view === "tests" && <TestsView data={data} onOpenProject={openProjectId} />}
      </main>
    </div>

    {project && !modal && <ProjectDetail project={project} data={data} onClose={() => setSelectedProject(null)} onRefresh={refresh} onEdit={p => { setEditProject(p); setTemplate(undefined); setModal("project"); }} onEditTask={openTaskId} onNotify={notify} onUpload={upload} />}
    {modal === "project" && <ProjectForm data={data} project={editProject} template={template} onClose={closeModal} onSubmit={saveProject} />}
    {modal === "task" && <TaskForm data={data} {...taskDefaults} task={editTask} onClose={closeModal} onSubmit={saveTask} onDelete={removeTask} />}
    {modal === "member" && <MemberForm member={editMember} onClose={closeModal} onSubmit={saveMember} />}

    {deleteProject && <Modal title="Удалить проект?" subtitle={deleteProject.title} onClose={() => setDeleteProject(null)}>
      <div className="modal-body"><p className="delete-warning">Проект и все связанные задачи и комментарии будут удалены. Это действие нельзя отменить.</p></div>
      <div className="modal-footer"><button className="button secondary" onClick={() => setDeleteProject(null)}>Отмена</button><button className="button danger-button" onClick={async () => { if (await run(() => api(`projects/${deleteProject.id}`, "DELETE"), "Проект удалён")) setDeleteProject(null); }}>Удалить проект</button></div>
    </Modal>}

    {modal === "activity" && <Modal title="Активность команды" subtitle="Последние действия в рабочем пространстве" onClose={closeModal}>
      <div className="modal-body activity-modal-list">{data.activities.map(a => <button key={a.id} onClick={() => { if (a.projectId) { setModal(null); openProjectId(a.projectId); } }}><span className="activity-modal-dot" /><div><strong>{data.members.find(m => m.id === a.memberId)?.name}</strong><p>{a.action}: {a.target}</p><small suppressHydrationWarning>{new Date(a.createdAt).toLocaleString("ru-RU")}</small></div></button>)}</div>
    </Modal>}

    {modal === "run" && <Modal title={install.downloadUrl ? "Запуск на вашем компьютере" : "Приложение запущено"} subtitle={install.downloadUrl ? "Windows 10 или 11. Устанавливать Node.js и базу данных не нужно" : "Вы работаете с локальной версией"} onClose={closeModal}>
      <div className="modal-body">{install.downloadUrl ? <>
        <ol className="run-steps">
          <li><strong>Скачайте архив</strong> кнопкой ниже.</li>
          <li><strong>Распакуйте его:</strong> правый клик по файлу → «Извлечь всё».</li>
          <li><strong>Дважды щёлкните START.bat</strong> в распакованной папке. Если Windows предупредит о неизвестном издателе, нажмите «Подробнее» → «Выполнить в любом случае» (или «Запустить»).</li>
          <li>Браузер откроется сам. <strong>Не закрывайте чёрное окно</strong>, пока работаете.</li>
        </ol>
        <div className="form-note">Ваши данные будут храниться в папке data внутри распакованной папки. Подробности — в файле «ИНСТРУКЦИЯ.txt».</div>
      </> : <ol className="run-steps">
        <li>Чтобы <strong>остановить</strong> приложение, закройте чёрное окно запуска.</li>
        <li>Чтобы <strong>открыть снова</strong>, дважды щёлкните START.bat.</li>
        <li>Все данные лежат в папке <strong>data</strong>. Для резервной копии остановите приложение и скопируйте её.</li>
      </ol>}</div>
      <div className="modal-footer"><button className="button secondary" onClick={closeModal}>Закрыть</button>{install.downloadUrl && <a className="button primary" href={install.downloadUrl} download><Download size={16} />Скачать архив ({install.downloadSize})</a>}</div>
    </Modal>}

    {modal === "import" && <Modal title="Импорт реестра из Excel" subtitle="Загружайте файл .xlsx с таблицей «Реестр» — создадутся работы с нормализованными статусами" onClose={closeModal}>
      <div className="modal-body form-stack">
        <div className="form-note">Строки таблицы «Реестр» преобразуются в работы. Статус и приоритет нормализуются по справочникам, даты Excel преобразуются в формат ГГГГ-ММ-ДД.</div>
        <label className="button secondary full" style={{ cursor: "pointer" }}><Upload size={16} />Выбрать файл .xlsx<input type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" hidden onChange={e => { const file = e.target.files?.[0]; e.target.value = ""; if (file) { void importExcel(file); setModal(null); } }} /></label>
      </div>
      <div className="modal-footer"><button className="button secondary" onClick={closeModal}>Закрыть</button></div>
    </Modal>}

    {modal === "help" && <Modal title="Помощь" subtitle="Всё, что нужно для работы" onClose={closeModal}>
      <div className="modal-body help-content">
        <div className="help-intro"><HelpCircle size={30} /><div><strong>Добро пожаловать в Север</strong><p>Пространство для проектов и командной работы.</p></div></div>
        <details open><summary>С чего начать?</summary><p>Откройте «Настройки» → «Данные» и очистите демо-данные. Затем измените свой профиль в разделе «Сотрудники», добавьте коллег и создайте первый проект.</p></details>
        <details><summary>Как создать проект?</summary><p>Нажмите «Создать проект», укажите название, срок, фото и участников. Можно начать с готового шаблона в разделе «Шаблоны».</p></details>
        <details><summary>Как управлять задачами?</summary><p>Откройте проект и добавьте задачу. В разделе «Мои задачи» перетаскивайте карточки между колонками или меняйте статус в списке. Прогресс проекта считается сам.</p></details>
        <details><summary>Где хранятся данные?</summary><p>В таблицах PostgreSQL. В версии для ПК — в папке data рядом с START.bat. Все операции доступны и через REST API.</p></details>
        <details><summary>Горячие клавиши</summary><p>Ctrl / ⌘ + K — поиск. Esc — закрыть окно.</p></details>
      </div>
    </Modal>}

    {modal === "settings" && <Modal title="Настройки пространства" subtitle="Настройте Север под вашу команду" onClose={closeModal}>
      <div className="detail-tabs">
        <button className={settingsTab === "general" ? "active" : ""} onClick={() => setSettingsTab("general")}><Building2 size={16} />Общие</button>
        <button className={settingsTab === "data" ? "active" : ""} onClick={() => setSettingsTab("data")}><Database size={16} />Данные</button>
        <button className={settingsTab === "api" ? "active" : ""} onClick={() => setSettingsTab("api")}><Code2 size={16} />API</button>
      </div>
      <div className="modal-body form-stack">
        {settingsTab === "general" && <>
          <label>Название отдела<input value={department} onChange={e => setDepartment(e.target.value)} /></label>
          <label className="checkbox-label"><input type="checkbox" checked={notifications} onChange={e => setNotifications(e.target.checked)} /><Bell size={16} />Показывать отметку о новых уведомлениях</label>
        </>}
        {settingsTab === "data" && <>
          <div className="settings-db"><span className="db-dot" /><div><strong>{install.embedded ? "Встроенная база PostgreSQL" : "Сервер PostgreSQL подключён"}</strong><p>{install.embedded ? "Файлы базы — в папке data" : "Данные сохраняются в SQL-таблицах"}</p></div><Check size={18} /></div>
          <div className="danger-zone"><div><strong>Начать с чистого листа</strong><p>Удаляет демо-проекты, задачи, документы и сотрудников. Ваш профиль и шаблоны останутся.</p></div><button className="button danger-button small" onClick={() => void resetData()}><Trash2 size={14} />Очистить данные</button></div>
        </>}
        {settingsTab === "api" && <>
          <div className="api-description"><strong>REST API · Node.js</strong><p>Данные передаются в формате JSON. Полный список методов — в файле README.</p></div>
          {["GET /api/workspace", "GET /api/projects?status=active", "POST /api/projects", "PATCH /api/projects/:id", "GET /api/tasks?projectId=p1", "POST /api/tasks", "PATCH /api/tasks/:id"].map(endpoint => <div className="api-endpoint" key={endpoint}><code>{endpoint}</code><button className="icon-button" aria-label="Копировать endpoint" onClick={async () => { await navigator.clipboard.writeText(endpoint); notify("Endpoint скопирован"); }}><Copy size={15} /></button></div>)}
          <a className="button secondary full" href="/api/workspace" target="_blank" rel="noreferrer"><ExternalLink size={16} />Открыть данные API</a>
        </>}
      </div>
      <div className="modal-footer"><button className="button secondary" onClick={closeModal}>Закрыть</button><button className="button primary" onClick={() => { localStorage.setItem("sever-department", department); localStorage.setItem("sever-notifications", String(notifications)); setModal(null); notify("Настройки сохранены"); }}><Check size={16} />Сохранить</button></div>
    </Modal>}
    {toast && <Toast message={toast.message} error={toast.error} />}
  </div>;
}
