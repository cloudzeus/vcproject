"use server";

import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { Decimal } from "@prisma/client/runtime/library";

const productSchema = z.object({
  name: z.string().min(1).max(300),
  description: z.string().optional(),
  code: z.string().max(100).optional(),
  slug: z.string().max(300).optional(),
  erpCode: z.string().max(100).optional(),
  manufactureCode: z.string().max(100).optional(),
  price: z.string().optional(),
  isService: z.boolean().default(false),
  categoryId: z.string().optional().nullable(),
  brandId: z.string().optional().nullable(),
});

export type ProductListItem = {
  id: string;
  name: string;
  description: string | null;
  code: string | null;
  slug: string | null;
  erpCode: string | null;
  manufactureCode: string | null;
  price: string | null;
  isService: boolean;
  categoryId: string | null;
  categoryName: string | null;
  brandId: string | null;
  brandName: string | null;
  image: string | null;
  createdAt: Date;
};

export async function getProducts(isService = false): Promise<ProductListItem[]> {
  await auth();
  const list = await prisma.product.findMany({
    where: { isService },
    orderBy: { createdAt: "desc" },
    include: {
      category: { select: { name: true } },
      brand: { select: { name: true } },
    },
  });
  return list.map((p) => ({
    id: p.id,
    name: p.name,
    description: p.description,
    code: p.code,
    slug: p.slug,
    erpCode: p.erpCode,
    manufactureCode: p.manufactureCode,
    price: p.price ? p.price.toString() : null,
    isService: p.isService,
    categoryId: p.categoryId,
    categoryName: p.category?.name ?? null,
    brandId: p.brandId,
    brandName: p.brand?.name ?? null,
    image: p.image,
    createdAt: p.createdAt,
  }));
}

export type ProductResult = { ok: true } | { ok: false; error: string };

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .trim();
}

export async function createProduct(
  formData: FormData,
  imageUrl?: string | null
): Promise<ProductResult> {
  await auth();
  const raw = {
    name: formData.get("name") ?? "",
    description: formData.get("description") ?? undefined,
    code: formData.get("code") ?? undefined,
    slug: formData.get("slug") ?? undefined,
    erpCode: formData.get("erpCode") ?? undefined,
    manufactureCode: formData.get("manufactureCode") ?? undefined,
    price: formData.get("price") ?? undefined,
    isService: formData.get("isService") === "true",
    categoryId: formData.get("categoryId") || null,
    brandId: formData.get("brandId") || null,
  };
  const parsed = productSchema.safeParse({
    ...raw,
    categoryId: raw.categoryId === "" ? null : raw.categoryId,
    brandId: raw.brandId === "" ? null : raw.brandId,
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues.map((e: { message: string }) => e.message).join(" ") };

  const slug = slugify(parsed.data.name);
  const existing = await prisma.product.findUnique({ where: { slug } });
  const finalSlug = existing ? `${slug}-${Date.now()}` : slug;

  try {
    await prisma.product.create({
      data: {
        name: parsed.data.name,
        description: parsed.data.description || undefined,
        code: parsed.data.code || undefined,
        slug: finalSlug,
        erpCode: parsed.data.erpCode || undefined,
        manufactureCode: parsed.data.manufactureCode || undefined,
        price: parsed.data.price ? new Decimal(parsed.data.price) : undefined,
        isService: parsed.data.isService,
        categoryId: parsed.data.categoryId ?? undefined,
        brandId: parsed.data.brandId ?? undefined,
        image: imageUrl || undefined,
      },
    });
    revalidatePath("/dashboard/products");
    revalidatePath("/dashboard/services");
    return { ok: true };
  } catch (e) {
    console.error(e);
    return { ok: false, error: "Failed to create product" };
  }
}

export async function updateProduct(
  id: string,
  formData: FormData,
  imageUrl?: string | null
): Promise<ProductResult> {
  await auth();
  const raw = {
    name: formData.get("name") ?? "",
    description: formData.get("description") ?? undefined,
    code: formData.get("code") ?? undefined,
    slug: formData.get("slug") ?? undefined,
    erpCode: formData.get("erpCode") ?? undefined,
    manufactureCode: formData.get("manufactureCode") ?? undefined,
    price: formData.get("price") ?? undefined,
    isService: formData.get("isService") === "true",
    categoryId: formData.get("categoryId") || null,
    brandId: formData.get("brandId") || null,
  };
  const parsed = productSchema.safeParse({
    ...raw,
    categoryId: raw.categoryId === "" ? null : raw.categoryId,
    brandId: raw.brandId === "" ? null : raw.brandId,
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues.map((e: { message: string }) => e.message).join(" ") };

  try {
    const newSlug = slugify(parsed.data.name);
    const slugConflict = await prisma.product.findFirst({
      where: { slug: newSlug, NOT: { id } },
    });
    const finalSlug = slugConflict ? `${newSlug}-${Date.now()}` : newSlug;

    const data: Record<string, unknown> = {
      name: parsed.data.name,
      description: parsed.data.description || null,
      code: parsed.data.code || null,
      slug: finalSlug,
      erpCode: parsed.data.erpCode || null,
      manufactureCode: parsed.data.manufactureCode || null,
      price: parsed.data.price ? new Decimal(parsed.data.price) : null,
      isService: parsed.data.isService,
      categoryId: parsed.data.categoryId ?? null,
      brandId: parsed.data.brandId ?? null,
    };
    if (imageUrl !== undefined) data.image = imageUrl || null;
    await prisma.product.update({ where: { id }, data });
    revalidatePath("/dashboard/products");
    revalidatePath("/dashboard/services");
    return { ok: true };
  } catch (e) {
    console.error(e);
    return { ok: false, error: "Failed to update product" };
  }
}

export async function deleteProduct(id: string): Promise<ProductResult> {
  await auth();
  try {
    await prisma.product.delete({ where: { id } });
    revalidatePath("/dashboard/products");
    revalidatePath("/dashboard/services");
    return { ok: true };
  } catch (e) {
    console.error(e);
    return { ok: false, error: "Failed to delete product" };
  }
}
