import { db, ensureSchema } from "@/db";
import { members, projects, tasks, comments, activities, documents, templates, remarks, improvements, testRuns } from "@/db/schema";
import { inDays } from "@/lib/types";

// Демонстрационные данные. Их можно удалить в «Настройках».
const person = (n: number, name: string, role: string, email: string, color: string) =>
  ({ id: `m${n}`, name, role, email, color, avatar: `/images/avatars/m${n}.png` });

const seedMembers = [
  person(1, "Алексей Морозов", "Руководитель отдела ИТО", "a.morozov@example.com", "#d6e7fb"),
  person(2, "Елена Смирнова", "Ведущий инженер-конструктор", "e.smirnova@example.com", "#fce4d8"),
  person(3, "Дмитрий Волков", "Инженер-конструктор", "d.volkov@example.com", "#e3ddfa"),
  person(4, "Анна Козлова", "Инженер-технолог", "a.kozlova@example.com", "#e4efda"),
  person(5, "Михаил Соколов", "Мастер опытного участка", "m.sokolov@example.com", "#f8e5bd"),
  person(6, "Ольга Петрова", "Инженер по качеству", "o.petrova@example.com", "#e6def8"),
  person(7, "Сергей Новиков", "Инженер-испытатель", "s.novikov@example.com", "#d9eeee"),
  person(8, "Ирина Белова", "Инженер КИПиА", "i.belova@example.com", "#f5dfed"),
];

const image = (name: string) => `/images/projects/${name}.png`;

type SeedProject = {
  title: string; description: string; status: string; category: string; factory: string; photo: string;
  done: number; total: number; dueInDays: number; memberNumbers: number[];
  workNumber: number; year: number; revision: string; direction: string; customer: string;
  kbStart: string; kbEnd: string; assemblyStart: string; assemblyEnd: string;
  needTests: string; testsStart: string; testsEnd: string; result: string; decision: string;
  blocker?: string;
};
const seedProjects: SeedProject[] = [
  { title: "C750 СВП К3 Р2", description: "Модернизация судового оборудования", status: "В работе", category: "Новая разработка", factory: "2037", photo: "engine", done: 8, total: 12, dueInDays: 6, memberNumbers: [1, 2, 3, 4, 5], workNumber: 1, year: 2026, revision: "Да", direction: "Новая разработка", customer: "Контракт", kbStart: "2026-02-01", kbEnd: "2026-03-15", assemblyStart: "2026-04-01", assemblyEnd: "2026-05-20", needTests: "Да", testsStart: "2026-06-01", testsEnd: "2026-06-30", result: "", decision: "" },
  { title: "C750 СВП К3 Р3", description: "Модернизация и испытания оборудования", status: "Закрыта", category: "Новая разработка", factory: "2038", photo: "factory", done: 12, total: 12, dueInDays: -7, memberNumbers: [2, 3, 6, 7], workNumber: 2, year: 2026, revision: "Да", direction: "Доработка, ремонт, обслуживание", customer: "Контракт", kbStart: "2025-09-01", kbEnd: "2025-10-15", assemblyStart: "2025-11-01", assemblyEnd: "2025-12-10", needTests: "Да", testsStart: "2025-12-15", testsEnd: "2025-12-25", result: "Прошло", decision: "В серию" },
  { title: "Система управления ЗМЗ", description: "Разработка и интеграция системы управления", status: "В работе", category: "Разработка", factory: "2041", photo: "pipes", done: 5, total: 12, dueInDays: 17, memberNumbers: [1, 3, 7, 8], workNumber: 3, year: 2026, revision: "Нет", direction: "Узлы, двигатели, стенд", customer: "Идея", kbStart: "2026-01-10", kbEnd: "2026-02-20", assemblyStart: "2026-03-01", assemblyEnd: "", needTests: "Да", testsStart: "", testsEnd: "", result: "", decision: "" },
  { title: "Капитальный ремонт К-180", description: "Восстановление узлов и диагностика", status: "План", category: "Ремонт", factory: "2019", photo: "tanks", done: 2, total: 8, dueInDays: 22, memberNumbers: [5, 4, 6], workNumber: 4, year: 2026, revision: "Не решено", direction: "Доработка, ремонт, обслуживание", customer: "Бюджет", kbStart: "2026-05-01", kbEnd: "2026-06-10", assemblyStart: "", assemblyEnd: "", needTests: "Нет", testsStart: "", testsEnd: "", result: "", decision: "" },
  { title: "Автоматизация линии №4", description: "Внедрение системы автоматического контроля", status: "В работе", category: "Автоматизация", factory: "2052", photo: "factory", done: 6, total: 10, dueInDays: 12, memberNumbers: [7, 1, 8], workNumber: 5, year: 2026, revision: "Нет", direction: "Узлы, двигатели, стенд", customer: "Заявка", kbStart: "2026-02-15", kbEnd: "2026-04-01", assemblyStart: "2026-04-20", assemblyEnd: "2026-05-30", needTests: "Да", testsStart: "2026-06-05", testsEnd: "2026-06-25", result: "", decision: "" },
  { title: "Диагностика СВП К2", description: "Комплексная диагностика и технический отчёт", status: "Закрыта", category: "Диагностика", factory: "2025", photo: "engine", done: 8, total: 8, dueInDays: -11, memberNumbers: [6, 2, 8], workNumber: 6, year: 2025, revision: "Да", direction: "Доработка, ремонт, обслуживание", customer: "Контракт", kbStart: "2025-03-01", kbEnd: "2025-04-10", assemblyStart: "", assemblyEnd: "", needTests: "Нет", testsStart: "", testsEnd: "", result: "Прошло", decision: "Сдано заказчику" },
  { title: "Обновление КИПиА", description: "Замена контрольно-измерительных приборов", status: "Закрыта", category: "Модернизация", factory: "2044", photo: "pipes", done: 6, total: 6, dueInDays: -14, memberNumbers: [8, 3, 7], workNumber: 7, year: 2025, revision: "Да", direction: "Узлы, двигатели, стенд", customer: "Бюджет", kbStart: "2025-01-05", kbEnd: "2025-02-15", assemblyStart: "2025-03-01", assemblyEnd: "2025-04-01", needTests: "Нет", testsStart: "", testsEnd: "", result: "Прошло", decision: "В серию" },
  { title: "Испытания гидросистемы", description: "Приёмочные испытания гидравлического комплекса", status: "Закрыта", category: "Испытания", factory: "2048", photo: "tanks", done: 8, total: 8, dueInDays: -9, memberNumbers: [4, 5, 6], workNumber: 8, year: 2025, revision: "Да", direction: "Сборка и глубокая переделка", customer: "Контракт", kbStart: "2025-05-01", kbEnd: "2025-06-01", assemblyStart: "2025-06-10", assemblyEnd: "2025-07-05", needTests: "Да", testsStart: "2025-07-10", testsEnd: "2025-07-25", result: "Есть замечания", decision: "Доработать" },
  { title: "Модернизация цеха №2", description: "Подготовка производственного участка", status: "Закрыта", category: "Модернизация", factory: "2008", photo: "factory", done: 6, total: 6, dueInDays: -29, memberNumbers: [1, 5], workNumber: 9, year: 2025, revision: "Да", direction: "Сборка и глубокая переделка", customer: "Бюджет", kbStart: "2025-02-01", kbEnd: "2025-03-10", assemblyStart: "2025-03-20", assemblyEnd: "2025-04-15", needTests: "Нет", testsStart: "", testsEnd: "", result: "Прошло", decision: "В серию" },
  { title: "Пуско-наладка К-120", description: "Пуско-наладочные работы и обучение персонала", status: "На паузе", category: "Испытания", factory: "2012", photo: "engine", done: 6, total: 6, dueInDays: 4, memberNumbers: [3, 8], workNumber: 10, year: 2026, revision: "Не решено", direction: "Сборка и глубокая переделка", customer: "Заявка", kbStart: "2026-01-20", kbEnd: "2026-03-01", assemblyStart: "2026-03-10", assemblyEnd: "2026-04-10", needTests: "Да", testsStart: "", testsEnd: "", result: "", decision: "", blocker: "Ждём решения" },
];

const taskNames = ["Анализ технического задания", "Обследование оборудования", "Подготовка проектной документации", "Согласование спецификации", "Закупка комплектующих", "Разработка 3D-модели", "Проверка технических параметров", "Подготовка рабочих чертежей", "Интеграция замка ЗМЗ на катер", "Настройка системы управления", "Проведение приёмочных испытаний", "Подготовка акта выполненных работ"];

const ago = (minutes: number) => new Date(Date.now() - minutes * 60000);

const globalForSeed = globalThis as typeof globalThis & { __severSeed?: Promise<void> };

export function ensureSeed() {
  globalForSeed.__severSeed ??= seed().catch(error => {
    globalForSeed.__severSeed = undefined;
    throw error;
  });
  return globalForSeed.__severSeed;
}

async function seed() {
  await ensureSchema();
  const existing = await db.select({ id: members.id }).from(members).limit(1);
  if (existing.length) return;

  const projectRows = seedProjects.map((p, i) => ({
    id: `p${i + 1}`,
    code: `ПРОЕКТ №${String(i + 1).padStart(3, "0")}`,
    title: p.title, description: p.description, status: p.status, category: p.category,
    factoryNumber: p.factory,
    image: image(p.photo),
    priority: i === 0 ? "Срочно" : "Обычная",
    progress: Math.round((p.done / p.total) * 100),
    totalTasks: p.total,
    completedTasks: p.done,
    dueDate: inDays(p.dueInDays),
    favorite: i === 0 || i === 2,
    archived: false,
    ownerId: `m${p.memberNumbers[0]}`,
    memberIds: p.memberNumbers.map(n => `m${n}`),
    workNumber: p.workNumber,
    year: p.year,
    revision: p.revision,
    direction: p.direction,
    customer: p.customer,
    blocker: p.blocker ?? "",
    missing: "",
    kbStart: p.kbStart, kbEnd: p.kbEnd,
    assemblyStart: p.assemblyStart, assemblyEnd: p.assemblyEnd,
    needTests: p.needTests,
    testsStart: p.testsStart, testsEnd: p.testsEnd,
    result: p.result,
    decision: p.decision,
    note: "",
    docFolder: "",
    task: "",
  }));

  const taskRows = projectRows.flatMap((p, pi) => Array.from({ length: p.totalTasks }, (_, i) => {
    const done = i < p.completedTasks;
    return {
      id: `t${pi + 1}-${i + 1}`,
      projectId: p.id,
      title: taskNames[i % taskNames.length],
      description: `В рамках работы «${p.title}». Проверить соответствие техническому заданию и согласовать результат с руководителем.`,
      status: done ? "done" : i === p.completedTasks ? "active" : "todo",
      priority: i === p.completedTasks ? "high" : "normal",
      assigneeId: p.memberIds[i % p.memberIds.length],
      dueDate: p.dueDate,
      completedAt: done ? ago(((pi * 11 + i * 5) % 52) * 1440 + 60) : null,
    };
  }));

  await db.transaction(async tx => {
    await tx.insert(members).values(seedMembers).onConflictDoNothing();
    await tx.insert(projects).values(projectRows).onConflictDoNothing();
    await tx.insert(tasks).values(taskRows).onConflictDoNothing();
    await tx.insert(remarks).values([
      { id: "r1", projectId: "p1", text: "Сварное шовное соединение требует перепроверки по новому регламенту", createdDate: "2026-06-20", responsibleId: "m3", dueDate: "2026-07-05", resolvedDate: "" },
      { id: "r2", projectId: "p1", text: "Не хватает сертификатов на поставляемый чугун", createdDate: "2026-06-25", responsibleId: "m4", dueDate: "2026-07-10", resolvedDate: "" },
      { id: "r3", projectId: "p5", text: "Комментарий по протоколу настройки контроллера", createdDate: "2026-06-15", responsibleId: "m7", dueDate: "2026-06-30", resolvedDate: "2026-06-28" },
    ]).onConflictDoNothing();
    await tx.insert(improvements).values([
      { id: "i1", model: "C750 СВП К3", change: "Усилить крепление кронштейна двигателя", reason: "Вибрация на испытаниях", projectId: "p2", date: "2026-01-15", authorRole: "Инженер-конструктор", verified: true, toRevision: "Да", revisionDone: "", link: "" },
      { id: "i2", model: "Система управления ЗМЗ", change: "Добавить защиту цепи датчиков", reason: "Сбои при перепадах напряжения", projectId: "p3", date: "2026-05-10", authorRole: "Ведущий инженер-конструктор", verified: true, toRevision: "Нет", revisionDone: "", link: "" },
      { id: "i3", model: "К-120", change: "Заменить уплотнения шарикового крана", reason: "Утечка под давлением", projectId: "p10", date: "2026-06-01", authorRole: "Мастер опытного участка", verified: false, toRevision: "Не решено", revisionDone: "", link: "" },
    ]).onConflictDoNothing();
    await tx.insert(testRuns).values([
      { id: "s1", projectId: "p2", date: "2025-12-20", place: "Стенд", conditions: "Номинальный режим,室温 +20 °C", engine: "ДВ-750", propeller: "ДРК-280", reduction: "1:3,2", rpm: "8500", thrust: "142 кгс", speed: "—", temperature: "+45 °C", runtime: "2 ч 15 мин", verdict: "Прошло", comment: "Замеры по протоколу № 741", link: "" },
      { id: "s2", projectId: "p8", date: "2025-07-15", place: "В цехе", conditions: "Гидравлический тест", engine: "—", propeller: "—", reduction: "—", rpm: "—", thrust: "—", speed: "—", temperature: "+30 °C", runtime: "45 мин", verdict: "Есть замечания", comment: "Масляная потребность выше нормы", link: "" },
    ]).onConflictDoNothing();
    await tx.insert(comments).values([
      { id: "c1", projectId: "p1", memberId: "m2", text: "Чертежи согласованы. Передала комплект документации в производство.", createdAt: ago(35) },
      { id: "c2", projectId: "p1", memberId: "m3", text: "Интеграция замка ЗМЗ завершена на 80%. Завтра проведём тестирование.", createdAt: ago(90) },
      { id: "c3", projectId: "p3", memberId: "m7", text: "Протокол испытаний готов. Ожидаем согласования от заказчика.", createdAt: ago(180) },
    ]).onConflictDoNothing();
    await tx.insert(activities).values([
      { id: "a1", memberId: "m2", projectId: "p1", action: "завершила задачу", target: "Подготовка рабочих чертежей", createdAt: ago(12) },
      { id: "a2", memberId: "m3", projectId: "p3", action: "добавил комментарий", target: "Система управления ЗМЗ", createdAt: ago(38) },
      { id: "a3", memberId: "m5", projectId: "p2", action: "закрыл работу", target: "C750 СВП К3 Р3", createdAt: ago(80) },
      { id: "a4", memberId: "m4", projectId: "p4", action: "создала задачу", target: "Диагностика основных узлов", createdAt: ago(125) },
    ]).onConflictDoNothing();
    await tx.insert(documents).values([
      { id: "d1", projectId: "p1", name: "Техническое задание.txt", kind: "TXT", size: "1 КБ", content: "ТЕХНИЧЕСКОЕ ЗАДАНИЕ\nРабота: C750 СВП К3 Р2\nЗаводской номер: 2037\n\n1. Модернизация судового оборудования.\n2. Интеграция замка ЗМЗ.\n3. Приёмочные испытания.\n\nОтветственный: Алексей Морозов." },
      { id: "d2", projectId: "p1", name: "Спецификация оборудования.csv", kind: "CSV", size: "1 КБ", content: "﻿Наименование;Количество;Единица\nЗамок ЗМЗ;1;шт.\nКонтроллер;2;шт.\nКабель;150;м" },
      { id: "d3", projectId: "p2", name: "Акт приёмочных испытаний.txt", kind: "TXT", size: "1 КБ", content: "АКТ ПРИЁМОЧНЫХ ИСПЫТАНИЙ\nРабота: C750 СВП К3 Р3\nРезультат: все испытания пройдены успешно.\nОтветственный: Елена Смирнова." },
      { id: "d4", projectId: "p3", name: "Схема управления.svg", kind: "SVG", size: "1 КБ", content: '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="240"><rect width="800" height="240" fill="#f4f7fc"/><text x="30" y="45" font-size="22" fill="#253d63">Схема управления ЗМЗ · v1.2</text><rect x="30" y="90" width="200" height="80" rx="10" fill="#dce9ff"/><text x="65" y="137" font-size="20" fill="#315eaa">Контроллер</text><path d="M230 130h65m240 0h65" stroke="#5c87cf" stroke-width="3"/><rect x="295" y="90" width="240" height="80" rx="10" fill="#e5f6ee"/><text x="365" y="137" font-size="20" fill="#328566">Датчики</text><rect x="600" y="90" width="170" height="80" rx="10" fill="#f0eafa"/><text x="620" y="137" font-size="16" fill="#7957a9">Механизмы</text></svg>' },
      { id: "d5", projectId: null, name: "Регламент отдела ИТО.txt", kind: "TXT", size: "1 КБ", content: "РЕГЛАМЕНТ ОТДЕЛА ИТО\n1. Планирование работ.\n2. Назначение ответственных.\n3. Контроль сроков.\n4. Приёмка результатов." },
      { id: "d6", projectId: "p4", name: "Смета ремонта.csv", kind: "CSV", size: "1 КБ", content: "﻿Работа;Стоимость\nДиагностика;50000\nРемонт узлов;180000\nИспытания;35000" },
    ]).onConflictDoNothing();
    await tx.insert(templates).values([
      { id: "tpl1", title: "Новая разработка", description: "Полный цикл: от ТЗ до приёмочных испытаний.", category: "Разработка", icon: "cpu", taskTitles: taskNames },
      { id: "tpl2", title: "Доработка и ремонт", description: "Устранение замечаний и восстановление узлов.", category: "Ремонт", icon: "wrench", taskTitles: ["Разбор замечания", "Разработка решения", "Согласование", "Внедрение", "Проверка"] },
      { id: "tpl3", title: "Сборка и переделка", description: "Сборка опытного участка и глубокая переделка.", category: "Производство", icon: "settings", taskTitles: ["Подготовка места", "Сборка узла", "Проверка", "Испытания"] },
      { id: "tpl4", title: "Приёмочные испытания", description: "Проверка качества и оформление акта.", category: "Контроль качества", icon: "shield", taskTitles: ["Подготовка протокола", "Проверка комплектности", "Функциональные испытания", "Испытания под нагрузкой", "Оформление акта"] },
    ]).onConflictDoNothing();
  });
}
