"use server";

import { auth } from "@/auth";
import { prisma } from "@/lib/db";

export type DashboardStats = {
  totalProjects: number;
  activeProjects: number;
  completedProjects: number;
  totalTasks: number;
  pendingTasks: number;
  inProgressTasks: number;
  completedTasks: number;
  totalProducts: number;
  totalServices: number;
  totalCustomers: number;
  totalSuppliers: number;
  totalBrands: number;
  totalUsers: number;
  avgCompletion: number;
  recentTasks: {
    id: string;
    title: string;
    status: string;
    projectName: string;
    assignedToName: string | null;
    updatedAt: Date;
  }[];
  projectsSummary: {
    id: string;
    name: string;
    status: string;
    completion: number;
    customerName: string | null;
    taskCount: number;
    endDate: Date | null;
  }[];
  tasksByStatus: { status: string; count: number }[];
  projectsByStatus: { status: string; count: number }[];
};

export async function getDashboardStats(): Promise<DashboardStats> {
  await auth();

  const [
    totalProjects,
    activeProjects,
    completedProjects,
    totalTasks,
    pendingTasks,
    inProgressTasks,
    completedTasks,
    totalProducts,
    totalServices,
    totalCustomers,
    totalSuppliers,
    totalBrands,
    totalUsers,
    avgCompletionResult,
    recentTasksRaw,
    projectsSummaryRaw,
  ] = await Promise.all([
    prisma.project.count(),
    prisma.project.count({ where: { status: { in: ["started", "in_progress"] } } }),
    prisma.project.count({ where: { status: "completed" } }),
    prisma.projectTask.count(),
    prisma.projectTask.count({ where: { status: "pending" } }),
    prisma.projectTask.count({ where: { status: "in_progress" } }),
    prisma.projectTask.count({ where: { status: "completed" } }),
    prisma.product.count({ where: { isService: false } }),
    prisma.product.count({ where: { isService: true } }),
    prisma.contact.count({ where: { isCustomer: true } }),
    prisma.contact.count({ where: { isSupplier: true } }),
    prisma.brand.count(),
    prisma.user.count(),
    prisma.project.aggregate({ _avg: { completion: true } }),
    prisma.projectTask.findMany({
      take: 6,
      orderBy: { updatedAt: "desc" },
      include: {
        project: { select: { name: true } },
        assignedTo: { select: { name: true, email: true } },
      },
    }),
    prisma.project.findMany({
      take: 6,
      orderBy: { updatedAt: "desc" },
      include: {
        customer: { select: { name: true } },
        _count: { select: { tasks: true } },
      },
    }),
  ]);

  const tasksByStatus = [
    { status: "pending", count: pendingTasks },
    { status: "in_progress", count: inProgressTasks },
    { status: "completed", count: completedTasks },
  ];

  const assignedCount = await prisma.project.count({ where: { status: "assigned" } });
  const startedCount = await prisma.project.count({ where: { status: "started" } });
  const inProgressProjCount = await prisma.project.count({ where: { status: "in_progress" } });

  const projectsByStatus = [
    { status: "assigned", count: assignedCount },
    { status: "started", count: startedCount },
    { status: "in_progress", count: inProgressProjCount },
    { status: "completed", count: completedProjects },
  ];

  return {
    totalProjects,
    activeProjects,
    completedProjects,
    totalTasks,
    pendingTasks,
    inProgressTasks,
    completedTasks,
    totalProducts,
    totalServices,
    totalCustomers,
    totalSuppliers,
    totalBrands,
    totalUsers,
    avgCompletion: Math.round(avgCompletionResult._avg.completion ?? 0),
    recentTasks: recentTasksRaw.map((t) => ({
      id: t.id,
      title: t.title,
      status: t.status,
      projectName: t.project.name,
      assignedToName: t.assignedTo?.name ?? t.assignedTo?.email ?? null,
      updatedAt: t.updatedAt,
    })),
    projectsSummary: projectsSummaryRaw.map((p) => ({
      id: p.id,
      name: p.name,
      status: p.status,
      completion: p.completion,
      customerName: p.customer?.name ?? null,
      taskCount: p._count.tasks,
      endDate: p.endDate,
    })),
    tasksByStatus,
    projectsByStatus,
  };
}
