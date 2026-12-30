import { NextRequest } from "next/server";
import { and, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import { projects, tasks, members, comments, documents, activities, remarks, improvements, testRuns } from "@/db/schema";
import { getWorkspace, logActivity, recalculateProject } from "@/lib/workspace";
import { ensureSeed } from "@/lib/seed";
import { ME, inDays } from "@/lib/types";
import { WORK_STATUSES, PRIORITIES, normalizeWorkStatus, normalizePriority } from "@/lib/registry";
import { parseXlsx, registryRowToProject, exportRegistryCsv } from "@/lib/excel";

const statuses = [...WORK_STATUSES];
const taskStatuses = ["todo", "active", "review", "done"];
const fail = (message: string, status = 400) => Response.json({ error: message }, { status });
const text = (value: unknown, max = 500) => (typeof value === "string" ? value.trim().slice(0, max) : "");
const isDate = (value: unknown): value is string => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
const isEmail = (value: unknown) => typeof value === "string" && /^[^\s@]+@[^\s@]+$/.test(value.trim());
const isImage = (value: unknown): value is string => typeof value === "string" && value.length < 1_500_000 && (value === "" || /^data:image\/(png|jpeg|webp);base64,/.test(value));
const strings = (value: unknown) => (Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : []);
const cellText = (row: unknown[], index: number) => {
  const v = row[index];
  return v === undefined || v === null ? "" : String(v).trim();
};
async function body(request: NextRequest) { try { return await request.json(); } catch { return null; } }

const STATUS_ALIASES: Record<string, 1> = {
  "план": 1, "черновик": 1, "новая": 1, "открыта": 1,
  "в работе": 1, "активна": 1, "в производстве": 1, "тест": 1, "тесты": 1,
  "на паузе": 1, "пауза": 1, "приостановлена": 1, "отложено": 1, "отложен": 1, "отложена": 1, "ждёт": 1, "ожидание": 1,
  "закрыта": 1, "завершена": 1,
  "отменена": 1, "отмена": 1,
};
/** Строгая проверка статуса: либо эталон, либо известный синоним (ТЗ, 5.1). */
function isKnownStatus(value: unknown): boolean {
  if (value === undefined || value === null) return true;
  if (typeof value !== "string") return false;
  const v = value.trim();
  return v === "" || (WORK_STATUSES as readonly string[]).includes(v) || STATUS_ALIASES[v.toLowerCase()] === 1;
}

// Сонабор полей реестра работы (ТЗ, 4.1).
function workFields(b: Record<string, unknown>): Partial<typeof projects.$inferInsert> {
  const num = (value: unknown, fallback = 0) => {
    const n = Number(value);
    return Number.isFinite(n) && n > 0 ? Math.trunc(n) : fallback;
  };
  return {
    workNumber: num(b.workNumber, 0),
    year: num(b.year, 0),
    revision: text(b.revision, 40),
    direction: text(b.direction, 120),
    customer: text(b.customer, 200),
    blocker: text(b.blocker, 120),
    missing: text(b.missing, 4000),
    kbStart: text(b.kbStart, 10),
    kbEnd: text(b.kbEnd, 10),
    assemblyStart: text(b.assemblyStart, 10),
    assemblyEnd: text(b.assemblyEnd, 10),
    needTests: text(b.needTests, 10),
    testsStart: text(b.testsStart, 10),
    testsEnd: text(b.testsEnd, 10),
    result: text(b.result, 500),
    decision: text(b.decision, 120),
    note: text(b.note, 2000),
    docFolder: text(b.docFolder, 200),
    task: text(b.task, 2000),
  };
}

/** Проверка эталонных дат: если обе заполнены — конец не раньше начала. */
function dateError(f: Partial<typeof projects.$inferInsert>): string | null {
  const pairs: Array<[keyof typeof projects.$inferInsert, keyof typeof projects.$inferInsert]> = [["kbStart", "kbEnd"], ["assemblyStart", "assemblyEnd"], ["testsStart", "testsEnd"]];
  for (const [a, b] of pairs) {
    const av = String(f[a] ?? "");
    const bv = String(f[b] ?? "");
    if (av && bv && /^\d{4}-\d{2}-\d{2}$/.test(av) && /^\d{4}-\d{2}-\d{2}$/.test(bv) && bv < av) {
      return `${a === "kbStart" ? "КБ" : a === "assemblyStart" ? "Сборка" : "Испытания"}: дата окончания раньше даты начала`;
    }
  }
  return null;
}

export async function routeGet(request: NextRequest, path: string[]) {
  try {
    const [resource, id] = path;
    const query = request.nextUrl.searchParams;

    if (resource === "documents" && id && query.has("download")) {
      await ensureSeed();
      const [doc] = await db.select().from(documents).where(eq(documents.id, id));
      if (!doc) return fail("Документ не найден", 404);
      const disposition = `attachment; filename*=UTF-8''${encodeURIComponent(doc.name)}`;
      if (doc.content.startsWith("data:")) {
        const [header, encoded] = doc.content.split(",");
        const type = header.slice(5).split(";")[0] || "application/octet-stream";
        return new Response(Buffer.from(encoded, "base64"), { headers: { "Content-Type": type, "Content-Disposition": disposition } });
      }
      return new Response(doc.content, { headers: { "Content-Type": "text/plain; charset=utf-8", "Content-Disposition": disposition } });
    }

    const data = await getWorkspace();
    if (resource === "workspace") return Response.json(data);
    if (resource === "export") {
      const csv = exportRegistryCsv(data.projects as unknown as Record<string, unknown>[]);
      return new Response(csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": "attachment; filename*=UTF-8''reestr-sever.csv" } });
    }
    if (resource === "projects") {
      if (id) {
        const item = data.projects.find(p => p.id === id);
        return item ? Response.json(item) : fail("Проект не найден", 404);
      }
      const status = query.get("status");
      const search = query.get("search")?.toLowerCase();
      return Response.json(data.projects.filter(p => (!status || p.status === status) && (!search || `${p.title} ${p.description}`.toLowerCase().includes(search))));
    }
    if (resource === "tasks") {
      const projectId = query.get("projectId");
      return Response.json(data.tasks.filter(t => (!projectId || t.projectId === projectId) && (!id || t.id === id)));
    }
    if (resource === "remarks") {
      if (id) {
        const item = data.remarks.find(r => r.id === id);
        return item ? Response.json(item) : fail("Замечание не найдено", 404);
      }
      const projectId = query.get("projectId");
      return Response.json(data.remarks.filter(r => !projectId || r.projectId === projectId));
    }
    if (resource === "improvements") return Response.json(data.improvements);
    if (resource === "test-runs") return Response.json(data.testRuns);
    if (resource === "members") return Response.json(data.members.filter(m => !m.removed));
    if (resource === "templates") return Response.json(data.templates);
    if (resource === "documents") return Response.json(data.documents);
    if (resource === "activities") return Response.json(data.activities);
    return fail("Ресурс не найден", 404);
  } catch (error) {
    console.error(error);
    return fail("Не удалось загрузить данные", 500);
  }
}

async function routeImport(request: NextRequest) {
    // Импорт реестра из Excel: POST multipart с файлом .xlsx (ТЗ, 7.1).
    let form: FormData;
    try { form = await request.formData(); } catch { return fail("Требуется файл Excel"); }
    const file = form.get("file");
    if (!file || !(file instanceof File)) return fail("Приложите файл .xlsx");
    if (file.size > 10 * 1024 * 1024) return fail("Файл слишком большой (максимум 10 МБ)");
    const buffer = Buffer.from(await file.arrayBuffer());
    const data = await getWorkspace();
    let sheets;
    try { sheets = await parseXlsx(buffer); } catch (e) { return fail(`Не удалось прочитать Excel: ${(e as Error).message}`); }
    const sheet = sheets.find(s => s.name.includes("Реестр")) ?? sheets[0];
    if (!sheet) return fail("В файле нет таблицы «Реестр»");
      // Ответственный по имени → id сотрудника.
      const byName = new Map(data.members.map(m => [m.name.trim().toLowerCase(), m.id]));
      const existingNumbers = new Set(data.projects.map(p => p.workNumber));
      let count = 0;
      for (let i = 0; i < sheet.rows.length; i++) {
        const row = sheet.rows[i];
        const first = cellText(row, 0);
        if (i < 3 || !first || /^\d+$/.test(first) === false) continue;
        if (!cellText(row, 1)) continue; // пустая строка с № без изделия — пропуск
        const values = registryRowToProject(row, Number(first));
        if (!values.title) continue;
        if (existingNumbers.has(values.workNumber as number)) continue; // номер уже есть в реестре
        // Ответственный из Excel по имени.
      const responsible = cellText(row, 14);
      const ownerId = responsible ? byName.get(responsible.toLowerCase()) || ME : ME;
      try {
        await db.insert(projects).values({
          id: crypto.randomUUID(),
          code: `ПРОЕКТ №${String(values.workNumber).padStart(3, "0")}`,
          title: text(values.title, 120),
          description: "",
          status: normalizeWorkStatus(values.status),
          category: text(values.direction, 80) || "Новая разработка",
          factoryNumber: text(values.factoryNumber, 40),
          image: "",
          priority: normalizePriority(values.priority),
          progress: 0,
          totalTasks: 0,
          completedTasks: 0,
          dueDate: isDate(values.dueDate) ? values.dueDate : inDays(30),
          favorite: false,
          archived: false,
          ownerId,
          memberIds: [ownerId],
          workNumber: values.workNumber as number,
          year: values.year as number,
          revision: text(values.revision, 40),
          direction: text(values.direction, 120),
          customer: text(values.customer, 200),
          blocker: text(values.blocker, 120),
          missing: text(values.missing, 4000),
          kbStart: text(values.kbStart, 10),
          kbEnd: text(values.kbEnd, 10),
          assemblyStart: text(values.assemblyStart, 10),
          assemblyEnd: text(values.assemblyEnd, 10),
          needTests: text(values.needTests, 10),
          testsStart: text(values.testsStart, 10),
          testsEnd: text(values.testsEnd, 10),
          result: text(values.result, 500),
          decision: text(values.decision, 120),
          note: text(values.note, 2000),
          docFolder: text(values.docFolder, 200),
          task: text(values.task, 2000),
          });
        count += 1;
        existingNumbers.add(values.workNumber as number);
      } catch (e) { console.error("import row error", e); }
    }
    return Response.json({ ok: true, imported: count });
}

export async function routePost(request: NextRequest, path: string[]) {
  try {
    await ensureSeed();
    const [resource] = path;
    // Импорт принимает multipart — JSON не парсится.
    if (resource === "import") { return routeImport(request); }
    const b = await body(request);
    if (!b || typeof b !== "object") return fail("Некорректный JSON");

    if (resource === "projects") {
      if (!text(b.title, 120)) return fail("Укажите название изделия");
      const all = await db.select({ code: projects.code }).from(projects);
      const number = Math.max(0, ...all.map(p => Number(p.code.replace(/\D/g, "")) || 0)) + 1;
      const id = crypto.randomUUID();
      const memberIds = strings(b.memberIds);
      if (!isKnownStatus(b.status)) return fail(`Недопустимый статус: ${text(b.status, 40) || "пустой"}`);
      const fields = workFields(b);
      const dateErr = dateError(fields);
      if (dateErr) return fail(dateErr);
      const status = normalizeWorkStatus(b.status);
      // Номер работы в реестре присваивается автоматически по порядку (ТЗ, 4.1).
      const workNumbers = await db.select({ workNumber: projects.workNumber }).from(projects);
      const nextWorkNumber = Math.max(0, ...workNumbers.map(p => p.workNumber)) + 1;
      const [project] = await db.insert(projects).values({
        id,
        code: `ПРОЕКТ №${String(number).padStart(3, "0")}`,
        title: text(b.title, 120),
        description: text(b.description, 2000),
        status,
        category: text(b.category, 80) || "Новая разработка",
        factoryNumber: text(b.factoryNumber, 40),
        dueDate: isDate(b.dueDate) ? b.dueDate : inDays(30),
        priority: normalizePriority(b.priority),
        ownerId: ME,
        memberIds: memberIds.length ? memberIds : [ME],
        image: isImage(b.image) ? b.image : "",
        ...fields,
        workNumber: fields.workNumber || nextWorkNumber,
      }).returning();
      const titles = strings(b.taskTitles).map(t => text(t, 200)).filter(Boolean).slice(0, 50);
      if (titles.length) {
        await db.insert(tasks).values(titles.map(title => ({ id: crypto.randomUUID(), projectId: id, title, assigneeId: ME, dueDate: project.dueDate })));
        await recalculateProject(id);
      }
      await logActivity("создал работу", project.title, id);
      return Response.json(project, { status: 201 });
    }

    if (resource === "tasks") {
      if (!text(b.title, 200)) return fail("Укажите название задачи");
      const [project] = await db.select().from(projects).where(eq(projects.id, text(b.projectId)));
      if (!project) return fail("Выберите проект", 404);
      const status = taskStatuses.includes(b.status) ? b.status : "todo";
      const [task] = await db.insert(tasks).values({
        id: crypto.randomUUID(),
        projectId: project.id,
        title: text(b.title, 200),
        description: text(b.description, 4000),
        assigneeId: text(b.assigneeId) || ME,
        status,
        priority: b.priority === "high" ? "high" : "normal",
        dueDate: isDate(b.dueDate) ? b.dueDate : project.dueDate,
        completedAt: status === "done" ? new Date() : null,
      }).returning();
      await recalculateProject(project.id);
      await logActivity("создал задачу", task.title, project.id);
      return Response.json(task, { status: 201 });
    }

    if (resource === "remarks") {
      if (!text(b.text, 4000) || !b.projectId) return fail("Введите текст замечания");
      const [project] = await db.select().from(projects).where(eq(projects.id, text(b.projectId)));
      if (!project) return fail("Выберите работу", 404);
      const [remark] = await db.insert(remarks).values({
        id: crypto.randomUUID(),
        projectId: project.id,
        text: text(b.text, 4000),
        createdDate: isDate(b.createdDate) ? b.createdDate : new Date().toISOString().slice(0, 10),
        responsibleId: text(b.responsibleId) || project.ownerId,
        dueDate: text(b.dueDate, 10),
        resolvedDate: text(b.resolvedDate, 10),
      }).returning();
      await logActivity("добавил замечание", text(b.text, 80), project.id);
      return Response.json(remark, { status: 201 });
    }

    if (resource === "improvements") {
      if (!text(b.model, 200) || !text(b.change, 2000)) return fail("Укажите изделие и что изменили");
      let projectId: string | null = text(b.projectId);
      if (projectId) {
        const [project] = await db.select().from(projects).where(eq(projects.id, projectId));
        if (!project) return fail("Работа не найдена", 404);
        projectId = project.id;
      } else {
        projectId = null;
      }
      const [improvement] = await db.insert(improvements).values({
        id: crypto.randomUUID(),
        model: text(b.model, 200),
        change: text(b.change, 2000),
        reason: text(b.reason, 2000),
        projectId,
        date: isDate(b.date) ? b.date : new Date().toISOString().slice(0, 10),
        authorRole: text(b.authorRole, 100),
        verified: b.verified === true,
        toRevision: text(b.toRevision, 40),
        revisionDone: text(b.revisionDone, 40),
        link: text(b.link, 500),
      }).returning();
      await logActivity("внёс доработку", text(b.change, 60), projectId || undefined);
      return Response.json(improvement, { status: 201 });
    }

    if (resource === "test-runs") {
      if (!isDate(b.date)) return fail("Укажите дату замера");
      if (!text(b.projectId)) return fail("Привяжите замер к работе");
      const [project] = await db.select().from(projects).where(eq(projects.id, text(b.projectId)));
      if (!project) return fail("Работа не найдена", 404);
      const [run] = await db.insert(testRuns).values({
        id: crypto.randomUUID(),
        projectId: project.id,
        date: b.date,
        place: text(b.place, 80),
        conditions: text(b.conditions, 500),
        engine: text(b.engine, 200),
        propeller: text(b.propeller, 200),
        reduction: text(b.reduction, 80),
        rpm: text(b.rpm, 80),
        thrust: text(b.thrust, 80),
        speed: text(b.speed, 80),
        temperature: text(b.temperature, 80),
        runtime: text(b.runtime, 80),
        verdict: text(b.verdict, 120),
        comment: text(b.comment, 2000),
        link: text(b.link, 500),
      }).returning();
      await logActivity("занёс замер испытаний", text(b.comment, 60) || "замер", project.id);
      return Response.json(run, { status: 201 });
    }

    if (resource === "comments") {
      if (!text(b.text, 4000) || !b.projectId) return fail("Введите комментарий");
      const [comment] = await db.insert(comments).values({ id: crypto.randomUUID(), projectId: text(b.projectId), memberId: ME, text: text(b.text, 4000) }).returning();
      await logActivity("добавил комментарий", text(b.text, 80), comment.projectId);
      return Response.json(comment, { status: 201 });
    }

    if (resource === "members") {
      if (!text(b.name, 100) || !isEmail(b.email)) return fail("Укажите имя и корректную почту");
      const [member] = await db.insert(members).values({ id: crypto.randomUUID(), name: text(b.name, 100), role: text(b.role, 100) || "Сотрудник", email: text(b.email, 150), color: "#e3eafa" }).returning();
      await logActivity("добавил сотрудника", member.name);
      return Response.json(member, { status: 201 });
    }

    if (resource === "documents") {
      if (!text(b.name, 200) || typeof b.content !== "string" || !b.content.startsWith("data:") || b.content.length > 7_500_000) return fail("Выберите файл размером до 5 МБ");
      const [doc] = await db.insert(documents).values({ id: crypto.randomUUID(), projectId: text(b.projectId) || null, name: text(b.name, 200), kind: text(b.kind, 10) || "FILE", size: text(b.size, 30), content: b.content }).returning({ id: documents.id, name: documents.name, projectId: documents.projectId });
      await logActivity("загрузил документ", doc.name, doc.projectId);
      return Response.json(doc, { status: 201 });
    }


    // Удаляет все рабочие данные, оставляя ваш профиль и шаблоны.
    if (resource === "reset") {
      if (b.confirm !== true) return fail("Требуется подтверждение");
      await db.transaction(async tx => {
        await tx.delete(activities);
        await tx.delete(testRuns);
        await tx.delete(improvements);
        await tx.delete(remarks);
        await tx.delete(documents);
        await tx.delete(comments);
        await tx.delete(tasks);
        await tx.delete(projects);
        await tx.delete(members).where(ne(members.id, ME));
      });
      return Response.json({ ok: true });
    }

    return fail("Ресурс не найден", 404);
  } catch (error) {
    console.error(error);
    return fail("Не удалось сохранить данные. Проверьте поля и попробуйте снова.", 500);
  }
}

export async function routePatch(request: NextRequest, path: string[]) {
  try {
    await ensureSeed();
    const [resource, id] = path;
    const b = await body(request);
    if (!b || !id) return fail("Некорректный запрос");

    if (resource === "projects") {
      const [existing] = await db.select().from(projects).where(eq(projects.id, id));
      if (!existing) return fail("Проект не найден", 404);
      const updates: Partial<typeof projects.$inferInsert> = {};
      if (typeof b.favorite === "boolean") updates.favorite = b.favorite;
      if (typeof b.archived === "boolean") updates.archived = b.archived;
      if (WORK_STATUSES.includes(b.status as never)) updates.status = b.status as typeof projects.$inferInsert.status;
      if (text(b.title, 120)) updates.title = text(b.title, 120);
      if (typeof b.description === "string") updates.description = text(b.description, 2000);
      if (text(b.category, 80)) updates.category = text(b.category, 80);
      if (typeof b.factoryNumber === "string") updates.factoryNumber = text(b.factoryNumber, 40);
      if (b.priority) updates.priority = normalizePriority(b.priority);
      if (isDate(b.dueDate)) updates.dueDate = b.dueDate;
      if (isImage(b.image)) updates.image = b.image;
      if (strings(b.memberIds).length) updates.memberIds = strings(b.memberIds);
      const fields = workFields(b);
      Object.assign(updates, fields);
      const dateErr = dateError(updates);
      if (dateErr) return fail(dateErr);
      if (!Object.keys(updates).length) return fail("Нет полей для обновления");

      const statusChanged = updates.status !== undefined && updates.status !== existing.status;
      if (statusChanged && !existing.totalTasks) updates.progress = (updates.status === "Закрыта" || updates.status === "Отменена") ? 100 : 0;
      const [project] = await db.update(projects).set(updates).where(eq(projects.id, id)).returning();
      if (statusChanged && project.status === "Закрыта") {
        await db.update(tasks).set({ status: "done", completedAt: new Date() }).where(and(eq(tasks.projectId, id), ne(tasks.status, "done")));
        await recalculateProject(id);
      }
      if (statusChanged) await logActivity(project.status === "Закрыта" ? "закрыл работу" : "изменил статус работы", project.title, id);
      return Response.json(project);
    }

    if (resource === "remarks") {
      const [existing] = await db.select().from(remarks).where(eq(remarks.id, id));
      if (!existing) return fail("Замечание не найдено", 404);
      const updates: Partial<typeof remarks.$inferInsert> = {};
      if (text(b.text, 4000)) updates.text = text(b.text, 4000);
      if (isDate(b.dueDate)) updates.dueDate = b.dueDate;
      if (typeof b.resolvedDate === "string") updates.resolvedDate = text(b.resolvedDate, 10);
      if (text(b.responsibleId)) updates.responsibleId = text(b.responsibleId);
      if (isDate(b.createdDate)) updates.createdDate = b.createdDate;
      if (!Object.keys(updates).length) return fail("Нет полей для обновления");
      const [remark] = await db.update(remarks).set(updates).where(eq(remarks.id, id)).returning();
      if (updates.resolvedDate && !existing.resolvedDate) await logActivity("устранил замечание", text(b.text, 60) || "замечание", existing.projectId);
      return Response.json(remark);
    }

    if (resource === "improvements") {
      const [existing] = await db.select().from(improvements).where(eq(improvements.id, id));
      if (!existing) return fail("Доработка не найдена", 404);
      const updates: Partial<typeof improvements.$inferInsert> = {};
      if (text(b.model, 200)) updates.model = text(b.model, 200);
      if (text(b.change, 2000)) updates.change = text(b.change, 2000);
      if (typeof b.reason === "string") updates.reason = text(b.reason, 2000);
      if (typeof b.verified === "boolean") updates.verified = b.verified;
      if (text(b.toRevision, 40)) updates.toRevision = text(b.toRevision, 40);
      if (text(b.revisionDone, 40)) updates.revisionDone = text(b.revisionDone, 40);
      if (text(b.link, 500)) updates.link = text(b.link, 500);
      if (isDate(b.date)) updates.date = b.date;
      if (!Object.keys(updates).length) return fail("Нет полей для обновления");
      const [improvement] = await db.update(improvements).set(updates).where(eq(improvements.id, id)).returning();
      return Response.json(improvement);
    }

    if (resource === "test-runs") {
      const [existing] = await db.select().from(testRuns).where(eq(testRuns.id, id));
      if (!existing) return fail("Замер не найден", 404);
      const updates: Partial<typeof testRuns.$inferInsert> = {};
      if (isDate(b.date)) updates.date = b.date;
      if (text(b.place, 80)) updates.place = text(b.place, 80);
      if (typeof b.conditions === "string") updates.conditions = text(b.conditions, 500);
      if (typeof b.engine === "string") updates.engine = text(b.engine, 200);
      if (typeof b.propeller === "string") updates.propeller = text(b.propeller, 200);
      if (typeof b.reduction === "string") updates.reduction = text(b.reduction, 80);
      if (typeof b.rpm === "string") updates.rpm = text(b.rpm, 80);
      if (typeof b.thrust === "string") updates.thrust = text(b.thrust, 80);
      if (typeof b.speed === "string") updates.speed = text(b.speed, 80);
      if (typeof b.temperature === "string") updates.temperature = text(b.temperature, 80);
      if (typeof b.runtime === "string") updates.runtime = text(b.runtime, 80);
      if (text(b.verdict, 120)) updates.verdict = text(b.verdict, 120);
      if (typeof b.comment === "string") updates.comment = text(b.comment, 2000);
      if (text(b.link, 500)) updates.link = text(b.link, 500);
      if (!Object.keys(updates).length) return fail("Нет полей для обновления");
      const [run] = await db.update(testRuns).set(updates).where(eq(testRuns.id, id)).returning();
      return Response.json(run);
    }

    if (resource === "tasks") {
      const [existing] = await db.select().from(tasks).where(eq(tasks.id, id));
      if (!existing) return fail("Задача не найдена", 404);
      const updates: Partial<typeof tasks.$inferInsert> = {};
      if (taskStatuses.includes(b.status as never)) updates.status = b.status as typeof tasks.$inferInsert.status;
      if (text(b.title, 200)) updates.title = text(b.title, 200);
      if (typeof b.description === "string") updates.description = text(b.description, 4000);
      if (text(b.assigneeId)) updates.assigneeId = text(b.assigneeId);
      if (b.priority) updates.priority = b.priority === "high" ? "high" : "normal";
      if (isDate(b.dueDate)) updates.dueDate = b.dueDate;
      if (text(b.projectId) && b.projectId !== existing.projectId) {
        const [target] = await db.select().from(projects).where(eq(projects.id, b.projectId));
        if (!target) return fail("Проект не найден", 404);
        updates.projectId = target.id;
      }
      if (!Object.keys(updates).length) return fail("Нет полей для обновления");

      const finished = updates.status === "done" && existing.status !== "done";
      if (finished) updates.completedAt = new Date();
      if (updates.status && updates.status !== "done") updates.completedAt = null;
      const [task] = await db.update(tasks).set(updates).where(eq(tasks.id, id)).returning();
      await recalculateProject(task.projectId);
      if (task.projectId !== existing.projectId) await recalculateProject(existing.projectId);
      if (finished) await logActivity("завершил задачу", task.title, task.projectId);
      return Response.json(task);
    }

    if (resource === "members") {
      const [existing] = await db.select().from(members).where(eq(members.id, id));
      if (!existing || existing.removed) return fail("Сотрудник не найден", 404);
      if (!text(b.name, 100) || !isEmail(b.email)) return fail("Укажите имя и корректную почту");
      const name = text(b.name, 100);
      const [member] = await db.update(members).set({
        name,
        role: text(b.role, 100) || "Сотрудник",
        email: text(b.email, 150),
        // Демо-фотография не должна остаться у человека с другим именем.
        ...(name !== existing.name ? { avatar: "" } : {}),
      }).where(eq(members.id, id)).returning();
      return Response.json(member);
    }

    return fail("Ресурс не найден", 404);
  } catch (error) {
    console.error(error);
    return fail("Не удалось обновить данные", 500);
  }
}

export async function routeDelete(path: string[]) {
  try {
    await ensureSeed();
    const [resource, id] = path;
    if (resource === "projects") {
      const [row] = await db.delete(projects).where(eq(projects.id, id)).returning();
      return row ? Response.json({ ok: true }) : fail("Проект не найден", 404);
    }
    if (resource === "tasks") {
      const [row] = await db.delete(tasks).where(eq(tasks.id, id)).returning();
      if (!row) return fail("Задача не найдена", 404);
      await recalculateProject(row.projectId);
      return Response.json({ ok: true });
    }
    if (resource === "remarks") {
      const [row] = await db.delete(remarks).where(eq(remarks.id, id)).returning({ id: remarks.id });
      return row ? Response.json({ ok: true }) : fail("Замечание не найдено", 404);
    }
    if (resource === "improvements") {
      const [row] = await db.delete(improvements).where(eq(improvements.id, id)).returning({ id: improvements.id });
      return row ? Response.json({ ok: true }) : fail("Доработка не найдена", 404);
    }
    if (resource === "test-runs") {
      const [row] = await db.delete(testRuns).where(eq(testRuns.id, id)).returning({ id: testRuns.id });
      return row ? Response.json({ ok: true }) : fail("Замер не найден", 404);
    }
    if (resource === "documents") {
      const [row] = await db.delete(documents).where(eq(documents.id, id)).returning({ id: documents.id });
      return row ? Response.json({ ok: true }) : fail("Документ не найден", 404);
    }
    if (resource === "members") {
      if (id === ME) return fail("Нельзя удалить собственный профиль");
      // Сотрудник скрывается, чтобы история комментариев и действий сохранилась.
      const [member] = await db.update(members).set({ removed: true }).where(eq(members.id, id)).returning();
      if (!member) return fail("Сотрудник не найден", 404);
      await db.update(tasks).set({ assigneeId: ME }).where(eq(tasks.assigneeId, id));
      await db.update(projects).set({ ownerId: ME }).where(eq(projects.ownerId, id));
      for (const project of await db.select().from(projects)) {
        if (!project.memberIds.includes(id)) continue;
        const rest = project.memberIds.filter(m => m !== id);
        await db.update(projects).set({ memberIds: rest.length ? rest : [ME] }).where(eq(projects.id, project.id));
      }
      return Response.json({ ok: true });
    }
    return fail("Ресурс не найден", 404);
  } catch (error) {
    console.error(error);
    return fail("Не удалось удалить данные", 500);
  }
}
