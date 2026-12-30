import { pgTable, text, integer, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";

export const members = pgTable("members", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  role: text("role").notNull(),
  email: text("email").notNull(),
  avatar: text("avatar").notNull().default(""),
  color: text("color").notNull().default("#3b82f6"),
  online: boolean("online").notNull().default(false),
  removed: boolean("removed").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const projects = pgTable("projects", {
  id: text("id").primaryKey(),
  code: text("code").notNull().unique(),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  status: text("status").notNull().default("План"),
  category: text("category").notNull().default("Новая разработка"),
  factoryNumber: text("factory_number").notNull().default(""),
  image: text("image").notNull().default(""),
  priority: text("priority").notNull().default("Обычная"),
  progress: integer("progress").notNull().default(0),
  totalTasks: integer("total_tasks").notNull().default(0),
  completedTasks: integer("completed_tasks").notNull().default(0),
  dueDate: text("due_date").notNull(),
  favorite: boolean("favorite").notNull().default(false),
  archived: boolean("archived").notNull().default(false),
  ownerId: text("owner_id").notNull().references(() => members.id),
  memberIds: jsonb("member_ids").$type<string[]>().notNull().default([]),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  // Поля реестра инновационного отдела (ТЗ, раздел 4.1).
  workNumber: integer("work_number").notNull().default(0),
  year: integer("year").notNull().default(0),
  revision: text("revision").notNull().default(""),
  direction: text("direction").notNull().default(""),
  customer: text("customer").notNull().default(""),
  blocker: text("blocker").notNull().default(""),
  missing: text("missing").notNull().default(""),
  kbStart: text("kb_start").notNull().default(""),
  kbEnd: text("kb_end").notNull().default(""),
  assemblyStart: text("assembly_start").notNull().default(""),
  assemblyEnd: text("assembly_end").notNull().default(""),
  needTests: text("need_tests").notNull().default(""),
  testsStart: text("tests_start").notNull().default(""),
  testsEnd: text("tests_end").notNull().default(""),
  result: text("result").notNull().default(""),
  decision: text("decision").notNull().default(""),
  note: text("note").notNull().default(""),
  docFolder: text("doc_folder").notNull().default(""),
  task: text("task").notNull().default(""),
});

export const tasks = pgTable("tasks", {
  id: text("id").primaryKey(),
  projectId: text("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  status: text("status").notNull().default("todo"),
  priority: text("priority").notNull().default("normal"),
  assigneeId: text("assignee_id").notNull().references(() => members.id),
  dueDate: text("due_date").notNull(),
  completedAt: timestamp("completed_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const comments = pgTable("comments", {
  id: text("id").primaryKey(),
  projectId: text("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
  memberId: text("member_id").notNull().references(() => members.id),
  text: text("text").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const activities = pgTable("activities", {
  id: text("id").primaryKey(),
  memberId: text("member_id").notNull().references(() => members.id),
  projectId: text("project_id").references(() => projects.id, { onDelete: "set null" }),
  action: text("action").notNull(),
  target: text("target").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const documents = pgTable("documents", {
  id: text("id").primaryKey(),
  projectId: text("project_id").references(() => projects.id, { onDelete: "set null" }),
  name: text("name").notNull(),
  kind: text("kind").notNull().default("PDF"),
  size: text("size").notNull().default("0 КБ"),
  content: text("content").notNull().default(""),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Замечания по работам (ТЗ, 4.2).
export const remarks = pgTable("remarks", {
  id: text("id").primaryKey(),
  projectId: text("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
  text: text("text").notNull(),
  createdDate: text("created_date").notNull().default(""),
  responsibleId: text("responsible_id").notNull().default("").references(() => members.id),
  dueDate: text("due_date").notNull().default(""),
  resolvedDate: text("resolved_date").notNull().default(""),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Доработки и патчи (ТЗ, 4.3).
export const improvements = pgTable("improvements", {
  id: text("id").primaryKey(),
  model: text("model").notNull(),
  change: text("change").notNull(),
  reason: text("reason").notNull().default(""),
  projectId: text("project_id").references(() => projects.id, { onDelete: "set null" }),
  date: text("date").notNull().default(""),
  authorRole: text("author_role").notNull().default(""),
  verified: boolean("verified").notNull().default(false),
  toRevision: text("to_revision").notNull().default(""),
  revisionDone: text("revision_done").notNull().default(""),
  link: text("link").notNull().default(""),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Замеры испытаний (ТЗ, 4.3).
export const testRuns = pgTable("test_runs", {
  id: text("id").primaryKey(),
  projectId: text("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
  date: text("date").notNull(),
  place: text("place").notNull().default(""),
  conditions: text("conditions").notNull().default(""),
  engine: text("engine").notNull().default(""),
  propeller: text("propeller").notNull().default(""),
  reduction: text("reduction").notNull().default(""),
  rpm: text("rpm").notNull().default(""),
  thrust: text("thrust").notNull().default(""),
  speed: text("speed").notNull().default(""),
  temperature: text("temperature").notNull().default(""),
  runtime: text("runtime").notNull().default(""),
  verdict: text("verdict").notNull().default(""),
  comment: text("comment").notNull().default(""),
  link: text("link").notNull().default(""),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const templates = pgTable("templates", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  category: text("category").notNull(),
  icon: text("icon").notNull().default("folder"),
  taskTitles: jsonb("task_titles").$type<string[]>().notNull().default([]),
});
