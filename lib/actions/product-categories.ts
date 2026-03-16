"use server";

import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const categorySchema = z.object({
  name: z.string().min(1).max(200),
  parentId: z.string().optional().nullable(),
  image: z.string().optional().nullable(),
});

export type CategoryListItem = {
  id: string;
  name: string;
  image: string | null;
  order: number;
  parentId: string | null;
  parentName: string | null;
};

export async function getProductCategories(): Promise<CategoryListItem[]> {
  await auth();
  const list = await prisma.productCategory.findMany({
    orderBy: { order: "asc" },
    include: { parent: { select: { name: true } } },
  });
  return list.map((c) => ({
    id: c.id,
    name: c.name,
    image: c.image,
    order: c.order,
    parentId: c.parentId,
    parentName: c.parent?.name ?? null,
  }));
}

export type CategoryResult = { ok: true } | { ok: false; error: string };

export async function createCategory(
  formData: FormData,
  imageUrl?: string | null
): Promise<CategoryResult> {
  await auth();
  const raw = {
    name: formData.get("name") ?? "",
    parentId: formData.get("parentId") || null,
    image: imageUrl || null,
  };
  const parsed = categorySchema.safeParse({
    ...raw,
    parentId: raw.parentId === "" ? null : raw.parentId,
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues.map((e: { message: string }) => e.message).join(" ") };
  }

  const maxOrder = await prisma.productCategory.aggregate({ _max: { order: true } });
  const nextOrder = (maxOrder._max.order ?? -1) + 1;

  try {
    await prisma.productCategory.create({
      data: {
        name: parsed.data.name,
        parentId: parsed.data.parentId ?? undefined,
        image: parsed.data.image ?? undefined,
        order: nextOrder,
      },
    });
    revalidatePath("/dashboard/categories");
    return { ok: true };
  } catch (e) {
    console.error(e);
    return { ok: false, error: "Failed to create category" };
  }
}

export async function updateCategory(
  id: string,
  formData: FormData,
  imageUrl?: string | null
): Promise<CategoryResult> {
  await auth();
  const raw = {
    name: formData.get("name") ?? "",
    parentId: formData.get("parentId") || null,
    image: imageUrl,
  };
  const parsed = categorySchema.safeParse({
    ...raw,
    parentId: raw.parentId === "" ? null : raw.parentId,
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues.map((e: { message: string }) => e.message).join(" ") };
  }

  try {
    const updateData: Record<string, unknown> = {
      name: parsed.data.name,
      parentId: parsed.data.parentId ?? null,
    };
    if (imageUrl !== undefined) {
      updateData.image = imageUrl || null;
    }
    await prisma.productCategory.update({
      where: { id },
      data: updateData,
    });
    revalidatePath("/dashboard/categories");
    return { ok: true };
  } catch (e) {
    console.error(e);
    return { ok: false, error: "Failed to update category" };
  }
}

export async function deleteCategory(id: string): Promise<CategoryResult> {
  await auth();
  try {
    await prisma.productCategory.delete({ where: { id } });
    revalidatePath("/dashboard/categories");
    return { ok: true };
  } catch (e) {
    console.error(e);
    return { ok: false, error: "Failed to delete category" };
  }
}

export async function reorderCategories(
  orderedIds: string[]
): Promise<CategoryResult> {
  await auth();
  try {
    await prisma.$transaction(
      orderedIds.map((id, index) =>
        prisma.productCategory.update({
          where: { id },
          data: { order: index },
        })
      )
    );
    revalidatePath("/dashboard/categories");
    return { ok: true };
  } catch (e) {
    console.error(e);
    return { ok: false, error: "Failed to reorder categories" };
  }
}
