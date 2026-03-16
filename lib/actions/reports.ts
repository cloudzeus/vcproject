"use server";

import { auth } from "@/auth";
import { prisma } from "@/lib/db";

// ── Daily Tasks Report ──

export type DailyTaskRow = {
  id: string;
  title: string;
  status: string;
  projectId: string;
  projectName: string;
  assignedToId: string | null;
  assignedToName: string | null;
  startedAt: Date | null;
  endedAt: Date | null;
  updatedAt: Date;
};

export type DailyTasksReport = {
  date: string;
  totalTasks: number;
  completedTasks: number;
  inProgressTasks: number;
  pendingTasks: number;
  byUser: { userName: string; total: number; completed: number; inProgress: number; pending: number }[];
  tasks: DailyTaskRow[];
};

export async function getDailyTasksReport(dateStr?: string): Promise<DailyTasksReport> {
  await auth();
  const date = dateStr ? new Date(dateStr) : new Date();
  const dayStart = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const dayEnd = new Date(dayStart.getTime() + 86400000);

  const tasks = await prisma.projectTask.findMany({
    where: {
      OR: [
        { updatedAt: { gte: dayStart, lt: dayEnd } },
        { startedAt: { gte: dayStart, lt: dayEnd } },
        { endedAt: { gte: dayStart, lt: dayEnd } },
      ],
    },
    orderBy: { updatedAt: "desc" },
    include: {
      project: { select: { name: true } },
      assignedTo: { select: { name: true, email: true } },
    },
  });

  const rows: DailyTaskRow[] = tasks.map((t) => ({
    id: t.id,
    title: t.title,
    status: t.status,
    projectId: t.projectId,
    projectName: t.project.name,
    assignedToId: t.assignedToId,
    assignedToName: t.assignedTo?.name ?? t.assignedTo?.email ?? null,
    startedAt: t.startedAt,
    endedAt: t.endedAt,
    updatedAt: t.updatedAt,
  }));

  const completed = rows.filter((r) => r.status === "completed").length;
  const inProgress = rows.filter((r) => r.status === "in_progress").length;
  const pending = rows.filter((r) => r.status === "pending").length;

  const userMap = new Map<string, { userName: string; total: number; completed: number; inProgress: number; pending: number }>();
  for (const r of rows) {
    const name = r.assignedToName ?? "Unassigned";
    const entry = userMap.get(name) ?? { userName: name, total: 0, completed: 0, inProgress: 0, pending: 0 };
    entry.total++;
    if (r.status === "completed") entry.completed++;
    else if (r.status === "in_progress") entry.inProgress++;
    else entry.pending++;
    userMap.set(name, entry);
  }

  return {
    date: dayStart.toISOString().split("T")[0],
    totalTasks: rows.length,
    completedTasks: completed,
    inProgressTasks: inProgress,
    pendingTasks: pending,
    byUser: Array.from(userMap.values()).sort((a, b) => b.total - a.total),
    tasks: rows,
  };
}

// ── Projects Report ──

export type ProjectReportRow = {
  id: string;
  name: string;
  status: string;
  completion: number;
  customerName: string | null;
  assignedToName: string | null;
  startDate: Date | null;
  endDate: Date | null;
  totalTasks: number;
  completedTasks: number;
  inProgressTasks: number;
  pendingTasks: number;
  totalItems: number;
  totalFiles: number;
};

export type ProjectsReport = {
  totalProjects: number;
  avgCompletion: number;
  byStatus: { status: string; count: number }[];
  projects: ProjectReportRow[];
};

export async function getProjectsReport(): Promise<ProjectsReport> {
  await auth();

  const projects = await prisma.project.findMany({
    orderBy: { updatedAt: "desc" },
    include: {
      customer: { select: { name: true } },
      assignedTo: { select: { name: true, email: true } },
      _count: { select: { items: true, files: true } },
      tasks: { select: { status: true } },
    },
  });

  const rows: ProjectReportRow[] = projects.map((p) => {
    const completedTasks = p.tasks.filter((t) => t.status === "completed").length;
    const inProgressTasks = p.tasks.filter((t) => t.status === "in_progress").length;
    const pendingTasks = p.tasks.filter((t) => t.status === "pending").length;
    return {
      id: p.id,
      name: p.name,
      status: p.status,
      completion: p.completion,
      customerName: p.customer?.name ?? null,
      assignedToName: p.assignedTo?.name ?? p.assignedTo?.email ?? null,
      startDate: p.startDate,
      endDate: p.endDate,
      totalTasks: p.tasks.length,
      completedTasks,
      inProgressTasks,
      pendingTasks,
      totalItems: p._count.items,
      totalFiles: p._count.files,
    };
  });

  const totalProjects = rows.length;
  const avgCompletion = totalProjects > 0 ? Math.round(rows.reduce((s, r) => s + r.completion, 0) / totalProjects) : 0;

  const statusMap = new Map<string, number>();
  for (const r of rows) statusMap.set(r.status, (statusMap.get(r.status) ?? 0) + 1);
  const byStatus = Array.from(statusMap.entries()).map(([status, count]) => ({ status, count }));

  return { totalProjects, avgCompletion, byStatus, projects: rows };
}
