"use server";

import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const projectSchema = z.object({
  name: z.string().min(1).max(300),
  description: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  status: z.string().default("assigned"),
  completion: z.number().min(0).max(100).default(0),
  address: z.string().max(500).optional(),
  zip: z.string().max(20).optional(),
  city: z.string().max(100).optional(),
  country: z.string().max(100).optional(),
  lat: z.number().optional().nullable(),
  lng: z.number().optional().nullable(),
  customerId: z.string().optional().nullable(),
  assignedToId: z.string().optional().nullable(),
  assigneeId: z.string().optional().nullable(),
  templateId: z.string().optional().nullable(),
});

export type ProjectListItem = {
  id: string;
  name: string;
  description: string | null;
  startDate: Date | null;
  endDate: Date | null;
  status: string;
  completion: number;
  address: string | null;
  zip: string | null;
  city: string | null;
  country: string | null;
  lat: number | null;
  lng: number | null;
  customerId: string | null;
  customerName: string | null;
  assignedToId: string | null;
  assignedToName: string | null;
  assigneeId: string | null;
  assigneeName: string | null;
  itemCount: number;
  fileCount: number;
  createdAt: Date;
};

export async function getProjects(): Promise<ProjectListItem[]> {
  await auth();
  const list = await prisma.project.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      customer: { select: { name: true } },
      assignedTo: { select: { name: true, email: true } },
      assignee: { select: { name: true, email: true } },
      _count: { select: { items: true, files: true } },
    },
  });
  return list.map((p) => ({
    id: p.id,
    name: p.name,
    description: p.description,
    startDate: p.startDate,
    endDate: p.endDate,
    status: p.status,
    completion: p.completion,
    address: p.address,
    zip: p.zip,
    city: p.city,
    country: p.country,
    lat: p.lat,
    lng: p.lng,
    customerId: p.customerId,
    customerName: p.customer?.name ?? null,
    assignedToId: p.assignedToId,
    assignedToName: p.assignedTo?.name ?? p.assignedTo?.email ?? null,
    assigneeId: p.assigneeId,
    assigneeName: p.assignee?.name ?? p.assignee?.email ?? null,
    itemCount: p._count.items,
    fileCount: p._count.files,
    createdAt: p.createdAt,
  }));
}

export type ProjectResult = { ok: true } | { ok: false; error: string };

export type ProjectTemplateItem = {
  id: string;
  name: string;
  description: string | null;
  taskCount: number;
  createdAt: Date;
};

type TemplateTaskSource = {
  id: string;
  parentId: string | null;
  title: string;
  description: string | null;
  order: number;
};

async function cloneTemplateTasksToProject(
  projectId: string,
  templateId: string,
  defaultAssignedToId: string | null
) {
  const templateTasks = await prisma.projectTemplateTask.findMany({
    where: { templateId },
    orderBy: { order: "asc" },
    select: {
      id: true,
      parentId: true,
      title: true,
      description: true,
      order: true,
    },
  });

  if (templateTasks.length === 0) return;

  const idMap = new Map<string, string>();
  const remaining = [...templateTasks];

  while (remaining.length > 0) {
    let createdInPass = 0;
    for (let i = remaining.length - 1; i >= 0; i--) {
      const task = remaining[i];
      if (task.parentId && !idMap.has(task.parentId)) continue;
      const created = await prisma.projectTask.create({
        data: {
          projectId,
          parentId: task.parentId ? idMap.get(task.parentId)! : null,
          title: task.title,
          description: task.description ?? undefined,
          order: task.order,
          status: "pending",
          assignedToId: defaultAssignedToId ?? undefined,
        },
      });
      idMap.set(task.id, created.id);
      remaining.splice(i, 1);
      createdInPass += 1;
    }

    if (createdInPass === 0) {
      throw new Error("Could not clone template tasks due to invalid parent hierarchy.");
    }
  }
}

async function createProjectTemplateFromTasks(
  name: string,
  description: string | undefined,
  sourceTasks: TemplateTaskSource[],
  sourceProjectId?: string
) {
  const template = await prisma.projectTemplate.create({
    data: {
      name,
      description: description || undefined,
      projectId: sourceProjectId,
    },
  });

  if (sourceTasks.length === 0) return template.id;

  const idMap = new Map<string, string>();
  const remaining = [...sourceTasks];

  while (remaining.length > 0) {
    let createdInPass = 0;
    for (let i = remaining.length - 1; i >= 0; i--) {
      const task = remaining[i];
      if (task.parentId && !idMap.has(task.parentId)) continue;
      const created = await prisma.projectTemplateTask.create({
        data: {
          templateId: template.id,
          parentId: task.parentId ? idMap.get(task.parentId)! : null,
          title: task.title,
          description: task.description ?? undefined,
          order: task.order,
          status: "pending",
        },
      });
      idMap.set(task.id, created.id);
      remaining.splice(i, 1);
      createdInPass += 1;
    }
    if (createdInPass === 0) {
      throw new Error("Could not create template due to invalid task hierarchy.");
    }
  }

  return template.id;
}

export async function getProjectTemplates(): Promise<ProjectTemplateItem[]> {
  await auth();
  const list = await prisma.projectTemplate.findMany({
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { tasks: true } } },
  });

  return list.map((tpl) => ({
    id: tpl.id,
    name: tpl.name,
    description: tpl.description,
    taskCount: tpl._count.tasks,
    createdAt: tpl.createdAt,
  }));
}

export async function saveProjectAsTemplate(
  projectId: string,
  name: string,
  description?: string
): Promise<ProjectResult> {
  await auth();
  if (!name.trim()) return { ok: false, error: "Template name is required" };

  try {
    const tasks = await prisma.projectTask.findMany({
      where: { projectId },
      orderBy: { order: "asc" },
      select: {
        id: true,
        parentId: true,
        title: true,
        description: true,
        order: true,
      },
    });

    await createProjectTemplateFromTasks(name.trim(), description, tasks, projectId);
    revalidatePath("/dashboard/projects");
    revalidatePath("/dashboard/projects/templates");
    return { ok: true };
  } catch (e) {
    console.error(e);
    return { ok: false, error: "Failed to save template" };
  }
}

export async function deleteProjectTemplate(id: string): Promise<ProjectResult> {
  await auth();
  try {
    await prisma.projectTemplate.delete({ where: { id } });
    revalidatePath("/dashboard/projects");
    revalidatePath("/dashboard/projects/templates");
    return { ok: true };
  } catch (e) {
    console.error(e);
    return { ok: false, error: "Failed to delete template" };
  }
}

export async function createProject(formData: FormData): Promise<ProjectResult> {
  await auth();
  const raw = {
    name: formData.get("name") ?? "",
    description: formData.get("description") ?? undefined,
    startDate: formData.get("startDate") ?? undefined,
    endDate: formData.get("endDate") ?? undefined,
    status: formData.get("status") ?? "assigned",
    completion: parseInt(formData.get("completion") as string) || 0,
    address: formData.get("address") ?? undefined,
    zip: formData.get("zip") ?? undefined,
    city: formData.get("city") ?? undefined,
    country: formData.get("country") ?? undefined,
    lat: formData.get("lat") ? parseFloat(formData.get("lat") as string) : null,
    lng: formData.get("lng") ? parseFloat(formData.get("lng") as string) : null,
    customerId: formData.get("customerId") || null,
    assignedToId: formData.get("assignedToId") || null,
    assigneeId: formData.get("assigneeId") || null,
    templateId: formData.get("templateId") || null,
  };
  const parsed = projectSchema.safeParse({
    ...raw,
    customerId: raw.customerId === "" ? null : raw.customerId,
    assignedToId: raw.assignedToId === "" ? null : raw.assignedToId,
    assigneeId: raw.assigneeId === "" ? null : raw.assigneeId,
    templateId: raw.templateId === "" ? null : raw.templateId,
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues.map((e: { message: string }) => e.message).join(" ") };

  const saveAsTemplate = String(formData.get("saveAsTemplate") ?? "") === "true";
  const templateName = String(formData.get("templateName") ?? "").trim();
  const templateDescription = String(formData.get("templateDescription") ?? "").trim();
  if (saveAsTemplate && !templateName) {
    return { ok: false, error: "Template name is required when saving as template" };
  }

  try {
    const createdProject = await prisma.project.create({
      data: {
        name: parsed.data.name,
        description: parsed.data.description || undefined,
        startDate: parsed.data.startDate ? new Date(parsed.data.startDate) : undefined,
        endDate: parsed.data.endDate ? new Date(parsed.data.endDate) : undefined,
        status: parsed.data.status,
        completion: parsed.data.completion,
        address: parsed.data.address || undefined,
        zip: parsed.data.zip || undefined,
        city: parsed.data.city || undefined,
        country: parsed.data.country || undefined,
        lat: parsed.data.lat ?? undefined,
        lng: parsed.data.lng ?? undefined,
        customerId: parsed.data.customerId ?? undefined,
        assignedToId: parsed.data.assignedToId ?? undefined,
        assigneeId: parsed.data.assigneeId ?? undefined,
      },
    });

    if (parsed.data.templateId) {
      await cloneTemplateTasksToProject(
        createdProject.id,
        parsed.data.templateId,
        parsed.data.assignedToId ?? null
      );
    }

    if (saveAsTemplate && templateName) {
      const tasks = await prisma.projectTask.findMany({
        where: { projectId: createdProject.id },
        orderBy: { order: "asc" },
        select: {
          id: true,
          parentId: true,
          title: true,
          description: true,
          order: true,
        },
      });
      await createProjectTemplateFromTasks(
        templateName,
        templateDescription || undefined,
        tasks,
        createdProject.id
      );
    }

    revalidatePath("/dashboard/projects");
    return { ok: true };
  } catch (e) {
    console.error(e);
    return { ok: false, error: "Failed to create project" };
  }
}

export async function updateProject(id: string, formData: FormData): Promise<ProjectResult> {
  await auth();
  const raw = {
    name: formData.get("name") ?? "",
    description: formData.get("description") ?? undefined,
    startDate: formData.get("startDate") ?? undefined,
    endDate: formData.get("endDate") ?? undefined,
    status: formData.get("status") ?? "assigned",
    completion: parseInt(formData.get("completion") as string) || 0,
    address: formData.get("address") ?? undefined,
    zip: formData.get("zip") ?? undefined,
    city: formData.get("city") ?? undefined,
    country: formData.get("country") ?? undefined,
    lat: formData.get("lat") ? parseFloat(formData.get("lat") as string) : null,
    lng: formData.get("lng") ? parseFloat(formData.get("lng") as string) : null,
    customerId: formData.get("customerId") || null,
    assignedToId: formData.get("assignedToId") || null,
    assigneeId: formData.get("assigneeId") || null,
    templateId: formData.get("templateId") || null,
  };
  const parsed = projectSchema.safeParse({
    ...raw,
    customerId: raw.customerId === "" ? null : raw.customerId,
    assignedToId: raw.assignedToId === "" ? null : raw.assignedToId,
    assigneeId: raw.assigneeId === "" ? null : raw.assigneeId,
    templateId: raw.templateId === "" ? null : raw.templateId,
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues.map((e: { message: string }) => e.message).join(" ") };

  const saveAsTemplate = String(formData.get("saveAsTemplate") ?? "") === "true";
  const templateName = String(formData.get("templateName") ?? "").trim();
  const templateDescription = String(formData.get("templateDescription") ?? "").trim();
  if (saveAsTemplate && !templateName) {
    return { ok: false, error: "Template name is required when saving as template" };
  }

  try {
    await prisma.project.update({
      where: { id },
      data: {
        name: parsed.data.name,
        description: parsed.data.description || null,
        startDate: parsed.data.startDate ? new Date(parsed.data.startDate) : null,
        endDate: parsed.data.endDate ? new Date(parsed.data.endDate) : null,
        status: parsed.data.status,
        completion: parsed.data.completion,
        address: parsed.data.address || null,
        zip: parsed.data.zip || null,
        city: parsed.data.city || null,
        country: parsed.data.country || null,
        lat: parsed.data.lat ?? null,
        lng: parsed.data.lng ?? null,
        customerId: parsed.data.customerId ?? null,
        assignedToId: parsed.data.assignedToId ?? null,
        assigneeId: parsed.data.assigneeId ?? null,
      },
    });

    if (saveAsTemplate && templateName) {
      const tasks = await prisma.projectTask.findMany({
        where: { projectId: id },
        orderBy: { order: "asc" },
        select: {
          id: true,
          parentId: true,
          title: true,
          description: true,
          order: true,
        },
      });
      await createProjectTemplateFromTasks(
        templateName,
        templateDescription || undefined,
        tasks,
        id
      );
    }

    revalidatePath("/dashboard/projects");
    return { ok: true };
  } catch (e) {
    console.error(e);
    return { ok: false, error: "Failed to update project" };
  }
}

export async function deleteProject(id: string): Promise<ProjectResult> {
  await auth();
  try {
    await prisma.project.delete({ where: { id } });
    revalidatePath("/dashboard/projects");
    return { ok: true };
  } catch (e) {
    console.error(e);
    return { ok: false, error: "Failed to delete project" };
  }
}

// ── Project Items ──

export type ProjectItemDetail = {
  id: string;
  productId: string;
  productName: string;
  productCode: string | null;
  isService: boolean;
  quantity: number;
  note: string | null;
};

export async function getProjectItems(projectId: string): Promise<ProjectItemDetail[]> {
  await auth();
  const list = await prisma.projectItem.findMany({
    where: { projectId },
    orderBy: { createdAt: "asc" },
    include: { product: { select: { name: true, code: true, isService: true } } },
  });
  return list.map((i) => ({
    id: i.id,
    productId: i.productId,
    productName: i.product.name,
    productCode: i.product.code,
    isService: i.product.isService,
    quantity: i.quantity,
    note: i.note,
  }));
}

export async function addProjectItem(
  projectId: string,
  formData: FormData
): Promise<ProjectResult> {
  await auth();
  const productId = formData.get("productId") as string;
  const quantity = parseInt(formData.get("quantity") as string) || 1;
  const note = (formData.get("note") as string) || undefined;
  if (!productId) return { ok: false, error: "Select a product or service" };

  try {
    await prisma.projectItem.create({
      data: { projectId, productId, quantity, note },
    });
    revalidatePath("/dashboard/projects");
    return { ok: true };
  } catch (e) {
    console.error(e);
    return { ok: false, error: "Failed to add item" };
  }
}

export async function deleteProjectItem(id: string): Promise<ProjectResult> {
  await auth();
  try {
    await prisma.projectItem.delete({ where: { id } });
    revalidatePath("/dashboard/projects");
    return { ok: true };
  } catch (e) {
    console.error(e);
    return { ok: false, error: "Failed to delete item" };
  }
}

// ── Project Files ──

export type ProjectFileItem = {
  id: string;
  name: string;
  url: string;
  size: number;
  mimeType: string | null;
  createdAt: Date;
};

export async function getProjectFiles(projectId: string): Promise<ProjectFileItem[]> {
  await auth();
  return prisma.projectFile.findMany({
    where: { projectId },
    orderBy: { createdAt: "desc" },
  });
}

export async function addProjectFiles(
  projectId: string,
  files: { name: string; url: string; size: number; mimeType: string }[]
): Promise<ProjectResult> {
  await auth();
  if (files.length === 0) return { ok: false, error: "No files" };

  try {
    await prisma.projectFile.createMany({
      data: files.map((f) => ({
        projectId,
        name: f.name,
        url: f.url,
        size: f.size,
        mimeType: f.mimeType,
      })),
    });
    revalidatePath("/dashboard/projects");
    return { ok: true };
  } catch (e) {
    console.error(e);
    return { ok: false, error: "Failed to add files" };
  }
}

export async function deleteProjectFile(id: string): Promise<ProjectResult> {
  await auth();
  try {
    await prisma.projectFile.delete({ where: { id } });
    revalidatePath("/dashboard/projects");
    return { ok: true };
  } catch (e) {
    console.error(e);
    return { ok: false, error: "Failed to delete file" };
  }
}
