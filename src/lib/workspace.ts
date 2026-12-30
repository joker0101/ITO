import { db } from "@/db";
import { members, projects, tasks, comments, activities, documents, templates, remarks, improvements, testRuns } from "@/db/schema";
import { asc, desc, eq } from "drizzle-orm";
import { ensureSeed } from "@/lib/seed";
import { ME, type Workspace } from "@/lib/types";

export async function getWorkspace(): Promise<Workspace> {
  await ensureSeed();
  const [projectRows, memberRows, taskRows, commentRows, activityRows, documentRows, templateRows, remarkRows, improvementRows, testRunRows] = await Promise.all([
    db.select().from(projects).orderBy(desc(projects.createdAt), asc(projects.code)),
    db.select().from(members).orderBy(asc(members.createdAt), asc(members.id)),
    db.select().from(tasks).orderBy(asc(tasks.createdAt), asc(tasks.id)),
    db.select().from(comments).orderBy(desc(comments.createdAt)),
    db.select().from(activities).orderBy(desc(activities.createdAt)).limit(100),
    // Содержимое файлов не передаётся вместе со списком — только при скачивании.
    db.select({ id: documents.id, projectId: documents.projectId, name: documents.name, kind: documents.kind, size: documents.size, createdAt: documents.createdAt }).from(documents).orderBy(desc(documents.createdAt)),
    db.select().from(templates).orderBy(asc(templates.id)),
    db.select().from(remarks).orderBy(desc(remarks.createdAt)),
    db.select().from(improvements).orderBy(desc(improvements.createdAt)),
    db.select().from(testRuns).orderBy(desc(testRuns.date), asc(testRuns.id)),
  ]);
  return JSON.parse(JSON.stringify({
    projects: projectRows, members: memberRows, tasks: taskRows, comments: commentRows,
    activities: activityRows, documents: documentRows, templates: templateRows,
    remarks: remarkRows, improvements: improvementRows, testRuns: testRunRows,
  }));
}

export async function recalculateProject(id: string) {
  const [project] = await db.select().from(projects).where(eq(projects.id, id));
  if (!project) return;
  const rows = await db.select().from(tasks).where(eq(tasks.projectId, id));
  const completed = rows.filter(t => t.status === "done").length;
  // Все задачи готовы — работа в реестре переходит в «Закрыта».
  const status = rows.length && completed === rows.length ? "Закрыта" : project.status === "Закрыта" && completed < rows.length ? "В работе" : project.status;
  const progress = rows.length ? Math.round((completed / rows.length) * 100) : status === "Закрыта" ? 100 : 0;
  await db.update(projects).set({ totalTasks: rows.length, completedTasks: completed, progress, status }).where(eq(projects.id, id));
}

export async function logActivity(action: string, target: string, projectId: string | null = null) {
  await db.insert(activities).values({ id: crypto.randomUUID(), memberId: ME, action, target, projectId });
}
