"use server";

import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const brandSchema = z.object({
  name: z.string().min(1).max(200),
});

export type BrandListItem = {
  id: string;
  name: string;
  logo: string | null;
};

export async function getBrands(): Promise<BrandListItem[]> {
  await auth();
  return prisma.brand.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true, logo: true },
  });
}

export type BrandResult = { ok: true } | { ok: false; error: string };

export async function createBrand(
  formData: FormData,
  logoUrl?: string | null
): Promise<BrandResult> {
  await auth();
  const parsed = brandSchema.safeParse({ name: formData.get("name") ?? "" });
  if (!parsed.success) return { ok: false, error: parsed.error.issues.map((e: { message: string }) => e.message).join(" ") };

  try {
    await prisma.brand.create({
      data: { name: parsed.data.name, logo: logoUrl || undefined },
    });
    revalidatePath("/dashboard/brands");
    return { ok: true };
  } catch (e) {
    console.error(e);
    return { ok: false, error: "Failed to create brand" };
  }
}

export async function updateBrand(
  id: string,
  formData: FormData,
  logoUrl?: string | null
): Promise<BrandResult> {
  await auth();
  const parsed = brandSchema.safeParse({ name: formData.get("name") ?? "" });
  if (!parsed.success) return { ok: false, error: parsed.error.issues.map((e: { message: string }) => e.message).join(" ") };

  try {
    const data: Record<string, unknown> = { name: parsed.data.name };
    if (logoUrl !== undefined) data.logo = logoUrl || null;
    await prisma.brand.update({ where: { id }, data });
    revalidatePath("/dashboard/brands");
    return { ok: true };
  } catch (e) {
    console.error(e);
    return { ok: false, error: "Failed to update brand" };
  }
}

export async function deleteBrand(id: string): Promise<BrandResult> {
  await auth();
  try {
    await prisma.brand.delete({ where: { id } });
    revalidatePath("/dashboard/brands");
    return { ok: true };
  } catch (e) {
    console.error(e);
    return { ok: false, error: "Failed to delete brand" };
  }
}
