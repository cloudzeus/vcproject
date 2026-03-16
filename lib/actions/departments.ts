"use server";

import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { z } from "zod";

const departmentSchema = z.object({
  name: z.string().min(1).max(200),
  description: z.string().max(2000).optional(),
  parentId: z.string().optional().nullable(),
  managerId: z.string().optional().nullable(),
});

export type DepartmentListItem = {
  id: string;
  name: string;
  description: string | null;
  parentId: string | null;
  parentName: string | null;
  managerId: string | null;
  managerName: string | null;
};

export async function getDepartments(): Promise<DepartmentListItem[]> {
  await auth();
  const list = await prisma.department.findMany({
    orderBy: { name: "asc" },
    include: {
      parent: { select: { name: true } },
      manager: { select: { name: true, email: true } },
    },
  });
  return list.map((d) => ({
    id: d.id,
    name: d.name,
    description: d.description,
    parentId: d.parentId,
    parentName: d.parent?.name ?? null,
    managerId: d.managerId,
    managerName: d.manager?.name ?? d.manager?.email ?? null,
  }));
}

export async function getDepartmentById(id: string) {
  await auth();
  return prisma.department.findUnique({
    where: { id },
    include: {
      parent: { select: { id: true, name: true } },
      manager: { select: { id: true, name: true, email: true } },
    },
  });
}

export type DepartmentUpdateResult = { ok: true } | { ok: false; error: string };

export async function createDepartment(
  formData: FormData
): Promise<DepartmentUpdateResult> {
  await auth();

  const raw = {
    name: formData.get("name") ?? "",
    description: formData.get("description") ?? undefined,
    parentId: formData.get("parentId") || null,
    managerId: formData.get("managerId") || null,
  };
  const parsed = departmentSchema.safeParse({
    ...raw,
    parentId: raw.parentId === "" ? null : raw.parentId,
    managerId: raw.managerId === "" ? null : raw.managerId,
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues.map((e: { message: string }) => e.message).join(" ") };
  }

  try {
    await prisma.department.create({
      data: {
        name: parsed.data.name,
        description: parsed.data.description,
        parentId: parsed.data.parentId ?? undefined,
        managerId: parsed.data.managerId ?? undefined,
      },
    });
    return { ok: true };
  } catch (e) {
    console.error(e);
    return { ok: false, error: "Failed to create department" };
  }
}

export async function updateDepartment(
  id: string,
  formData: FormData
): Promise<DepartmentUpdateResult> {
  await auth();

  const raw = {
    name: formData.get("name") ?? "",
    description: formData.get("description") ?? undefined,
    parentId: formData.get("parentId") || null,
    managerId: formData.get("managerId") || null,
  };
  const parsed = departmentSchema.safeParse({
    ...raw,
    parentId: raw.parentId === "" ? null : raw.parentId,
    managerId: raw.managerId === "" ? null : raw.managerId,
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues.map((e: { message: string }) => e.message).join(" ") };
  }

  try {
    await prisma.department.update({
      where: { id },
      data: {
        name: parsed.data.name,
        description: parsed.data.description,
        parentId: parsed.data.parentId ?? undefined,
        managerId: parsed.data.managerId ?? undefined,
      },
    });
    return { ok: true };
  } catch (e) {
    console.error(e);
    return { ok: false, error: "Failed to update department" };
  }
}

export async function deleteDepartment(id: string): Promise<DepartmentUpdateResult> {
  await auth();
  try {
    await prisma.department.delete({ where: { id } });
    return { ok: true };
  } catch (e) {
    console.error(e);
    return { ok: false, error: "Failed to delete department" };
  }
}
