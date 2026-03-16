"use server";

import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { notifyTaskStatusChange } from "@/lib/task-status-notifier";

export type TaskItem = {
  id: string;
  projectId: string;
  parentId: string | null;
  title: string;
  description: string | null;
  startedAt: Date | null;
  endedAt: Date | null;
  order: number;
  status: string;
  assignedToId: string | null;
  assignedToName: string | null;
  fileCount: number;
  children: TaskItem[];
};

export type KanbanTask = {
  id: string;
  projectId: string;
  projectName: string;
  parentId: string | null;
  title: string;
  description: string | null;
  startedAt: Date | null;
  endedAt: Date | null;
  order: number;
  status: string;
  assignedToId: string | null;
  assignedToName: string | null;
  fileCount: number;
};

export async function getProjectTasks(projectId: string): Promise<TaskItem[]> {
  await auth();
  const all = await prisma.projectTask.findMany({
    where: { projectId },
    orderBy: { order: "asc" },
    include: {
      assignedTo: { select: { name: true, email: true } },
      _count: { select: { files: true } },
    },
  });

  const map = new Map<string | null, typeof all>();
  for (const t of all) {
    const key = t.parentId;
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(t);
  }

  function buildTree(parentId: string | null): TaskItem[] {
    const items = map.get(parentId) ?? [];
    return items.map((t) => ({
      id: t.id,
      projectId: t.projectId,
      parentId: t.parentId,
      title: t.title,
      description: t.description,
      startedAt: t.startedAt,
      endedAt: t.endedAt,
      order: t.order,
      status: t.status,
      assignedToId: t.assignedToId,
      assignedToName: t.assignedTo?.name ?? t.assignedTo?.email ?? null,
      fileCount: t._count.files,
      children: buildTree(t.id),
    }));
  }

  return buildTree(null);
}

export type TaskResult = { ok: true } | { ok: false; error: string };

async function recalcProjectCompletion(projectId: string) {
  const allTasks = await prisma.projectTask.findMany({
    where: { projectId },
    select: { status: true },
  });
  if (allTasks.length === 0) {
    await prisma.project.update({ where: { id: projectId }, data: { completion: 0 } });
    return;
  }
  const completed = allTasks.filter((t) => t.status === "completed").length;
  const pct = Math.round((completed / allTasks.length) * 100);
  await prisma.project.update({ where: { id: projectId }, data: { completion: pct } });
}

export async function createTask(
  projectId: string,
  data: {
    title: string;
    description?: string;
    startedAt?: string;
    endedAt?: string;
    assignedToId?: string;
    parentId?: string;
  }
): Promise<TaskResult> {
  await auth();
  if (!data.title?.trim()) return { ok: false, error: "Title is required" };

  const maxOrder = await prisma.projectTask.aggregate({
    where: { projectId, parentId: data.parentId ?? null },
    _max: { order: true },
  });

  try {
    await prisma.projectTask.create({
      data: {
        projectId,
        parentId: data.parentId || undefined,
        title: data.title,
        description: data.description || undefined,
        startedAt: data.startedAt ? new Date(data.startedAt) : undefined,
        endedAt: data.endedAt ? new Date(data.endedAt) : undefined,
        assignedToId: data.assignedToId || undefined,
        order: (maxOrder._max.order ?? -1) + 1,
        status: "pending",
      },
    });
    await recalcProjectCompletion(projectId);
    revalidatePath("/dashboard/projects");
    return { ok: true };
  } catch (e) {
    console.error(e);
    return { ok: false, error: "Failed to create task" };
  }
}

export async function updateTask(
  id: string,
  data: {
    title: string;
    description?: string;
    startedAt?: string;
    endedAt?: string;
    assignedToId?: string;
    status?: string;
  }
): Promise<TaskResult> {
  await auth();
  if (!data.title?.trim()) return { ok: false, error: "Title is required" };

  try {
    const task = await prisma.projectTask.update({
      where: { id },
      data: {
        title: data.title,
        description: data.description || null,
        startedAt: data.startedAt ? new Date(data.startedAt) : null,
        endedAt: data.endedAt ? new Date(data.endedAt) : null,
        assignedToId: data.assignedToId || null,
        status: data.status ?? undefined,
      },
    });
    await recalcProjectCompletion(task.projectId);
    revalidatePath("/dashboard/projects");
    return { ok: true };
  } catch (e) {
    console.error(e);
    return { ok: false, error: "Failed to update task" };
  }
}

export async function updateTaskStatus(
  id: string,
  status: string
): Promise<TaskResult> {
  await auth();
  try {
    const previousTask = await prisma.projectTask.findUnique({
      where: { id },
      select: { status: true },
    });
    const task = await prisma.projectTask.update({
      where: { id },
      data: { status },
    });
    if (previousTask && previousTask.status !== status) {
      notifyTaskStatusChange({
        taskId: id,
        previousStatus: previousTask.status,
        newStatus: status,
      }).catch((error) => {
        console.error("Task status notification failed:", error);
      });
    }
    await recalcProjectCompletion(task.projectId);
    revalidatePath("/dashboard/projects");
    return { ok: true };
  } catch (e) {
    console.error(e);
    return { ok: false, error: "Failed to update status" };
  }
}

export async function deleteTask(id: string): Promise<TaskResult> {
  await auth();
  try {
    const task = await prisma.projectTask.findUnique({ where: { id }, select: { projectId: true } });
    await prisma.projectTask.delete({ where: { id } });
    if (task) await recalcProjectCompletion(task.projectId);
    revalidatePath("/dashboard/projects");
    return { ok: true };
  } catch (e) {
    console.error(e);
    return { ok: false, error: "Failed to delete task" };
  }
}

export async function reorderTasks(orderedIds: string[]): Promise<TaskResult> {
  await auth();
  try {
    await prisma.$transaction(
      orderedIds.map((id, index) =>
        prisma.projectTask.update({ where: { id }, data: { order: index } })
      )
    );
    revalidatePath("/dashboard/projects");
    return { ok: true };
  } catch (e) {
    console.error(e);
    return { ok: false, error: "Failed to reorder" };
  }
}

// ── Task Files ──

export type TaskFileItem = {
  id: string;
  name: string;
  url: string;
  size: number;
  mimeType: string | null;
};

export async function getTaskFiles(taskId: string): Promise<TaskFileItem[]> {
  await auth();
  return prisma.projectTaskFile.findMany({
    where: { taskId },
    orderBy: { createdAt: "desc" },
  });
}

export async function addTaskFiles(
  taskId: string,
  files: { name: string; url: string; size: number; mimeType: string }[]
): Promise<TaskResult> {
  await auth();
  try {
    await prisma.projectTaskFile.createMany({
      data: files.map((f) => ({ taskId, ...f })),
    });
    revalidatePath("/dashboard/projects");
    return { ok: true };
  } catch (e) {
    console.error(e);
    return { ok: false, error: "Failed to add files" };
  }
}

export async function deleteTaskFile(id: string): Promise<TaskResult> {
  await auth();
  try {
    await prisma.projectTaskFile.delete({ where: { id } });
    revalidatePath("/dashboard/projects");
    return { ok: true };
  } catch (e) {
    console.error(e);
    return { ok: false, error: "Failed to delete file" };
  }
}

// ── Flat task queries for Kanban ──

async function toKanbanTasks(
  tasks: Awaited<ReturnType<typeof prisma.projectTask.findMany>>
): Promise<KanbanTask[]> {
  return tasks.map((t) => ({
    id: t.id,
    projectId: (t as Record<string, unknown>).projectId as string,
    projectName: ((t as Record<string, unknown>).project as { name: string } | undefined)?.name ?? "",
    parentId: t.parentId,
    title: t.title,
    description: t.description,
    startedAt: t.startedAt,
    endedAt: t.endedAt,
    order: t.order,
    status: t.status,
    assignedToId: t.assignedToId,
    assignedToName:
      ((t as Record<string, unknown>).assignedTo as { name?: string; email?: string } | null)?.name ??
      ((t as Record<string, unknown>).assignedTo as { name?: string; email?: string } | null)?.email ??
      null,
    fileCount: ((t as Record<string, unknown>)._count as { files: number })?.files ?? 0,
  }));
}

export async function getProjectTasksFlat(projectId: string): Promise<KanbanTask[]> {
  await auth();
  const tasks = await prisma.projectTask.findMany({
    where: { projectId },
    orderBy: { order: "asc" },
    include: {
      project: { select: { name: true } },
      assignedTo: { select: { name: true, email: true } },
      _count: { select: { files: true } },
    },
  });
  return toKanbanTasks(tasks);
}

export async function getAllTasks(): Promise<KanbanTask[]> {
  await auth();
  const tasks = await prisma.projectTask.findMany({
    orderBy: { order: "asc" },
    include: {
      project: { select: { name: true } },
      assignedTo: { select: { name: true, email: true } },
      _count: { select: { files: true } },
    },
  });
  return toKanbanTasks(tasks);
}

export async function getUserTasks(userId: string): Promise<KanbanTask[]> {
  await auth();
  const tasks = await prisma.projectTask.findMany({
    where: { assignedToId: userId },
    orderBy: { order: "asc" },
    include: {
      project: { select: { name: true } },
      assignedTo: { select: { name: true, email: true } },
      _count: { select: { files: true } },
    },
  });
  return toKanbanTasks(tasks);
}
