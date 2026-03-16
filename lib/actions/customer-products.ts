"use server";

import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const cpSchema = z.object({
  productId: z.string().min(1),
  serialNumber: z.string().max(200).optional(),
  warrantyExpires: z.string().optional(),
});

export type CustomerProductItem = {
  id: string;
  productId: string;
  productName: string;
  productCode: string | null;
  serialNumber: string | null;
  warrantyExpires: Date | null;
  createdAt: Date;
};

export async function getCustomerProducts(
  contactId: string
): Promise<CustomerProductItem[]> {
  await auth();
  const list = await prisma.customerProduct.findMany({
    where: { contactId },
    orderBy: { createdAt: "desc" },
    include: {
      product: { select: { name: true, code: true } },
    },
  });
  return list.map((cp) => ({
    id: cp.id,
    productId: cp.productId,
    productName: cp.product.name,
    productCode: cp.product.code,
    serialNumber: cp.serialNumber,
    warrantyExpires: cp.warrantyExpires,
    createdAt: cp.createdAt,
  }));
}

export type CPResult = { ok: true } | { ok: false; error: string };

export async function addCustomerProduct(
  contactId: string,
  formData: FormData
): Promise<CPResult> {
  await auth();
  const raw = {
    productId: formData.get("productId") ?? "",
    serialNumber: formData.get("serialNumber") ?? undefined,
    warrantyExpires: formData.get("warrantyExpires") ?? undefined,
  };
  const parsed = cpSchema.safeParse(raw);
  if (!parsed.success)
    return { ok: false, error: parsed.error.issues.map((e: { message: string }) => e.message).join(" ") };

  try {
    await prisma.customerProduct.create({
      data: {
        contactId,
        productId: parsed.data.productId,
        serialNumber: parsed.data.serialNumber || undefined,
        warrantyExpires: parsed.data.warrantyExpires
          ? new Date(parsed.data.warrantyExpires)
          : undefined,
      },
    });
    revalidatePath("/dashboard/customers");
    return { ok: true };
  } catch (e) {
    console.error(e);
    return { ok: false, error: "Failed to add product" };
  }
}

export async function updateCustomerProduct(
  id: string,
  formData: FormData
): Promise<CPResult> {
  await auth();
  const raw = {
    productId: formData.get("productId") ?? "",
    serialNumber: formData.get("serialNumber") ?? undefined,
    warrantyExpires: formData.get("warrantyExpires") ?? undefined,
  };
  const parsed = cpSchema.safeParse(raw);
  if (!parsed.success)
    return { ok: false, error: parsed.error.issues.map((e: { message: string }) => e.message).join(" ") };

  try {
    await prisma.customerProduct.update({
      where: { id },
      data: {
        productId: parsed.data.productId,
        serialNumber: parsed.data.serialNumber || null,
        warrantyExpires: parsed.data.warrantyExpires
          ? new Date(parsed.data.warrantyExpires)
          : null,
      },
    });
    revalidatePath("/dashboard/customers");
    return { ok: true };
  } catch (e) {
    console.error(e);
    return { ok: false, error: "Failed to update" };
  }
}

export async function deleteCustomerProduct(id: string): Promise<CPResult> {
  await auth();
  try {
    await prisma.customerProduct.delete({ where: { id } });
    revalidatePath("/dashboard/customers");
    return { ok: true };
  } catch (e) {
    console.error(e);
    return { ok: false, error: "Failed to delete" };
  }
}
