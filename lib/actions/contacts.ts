"use server";

import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const contactSchema = z.object({
  name: z.string().min(1).max(300),
  afm: z.string().max(50).optional(),
  phone01: z.string().max(50).optional(),
  phone02: z.string().max(50).optional(),
  email: z.string().email().optional().or(z.literal("")),
  address: z.string().max(500).optional(),
  city: z.string().max(100).optional(),
  country: z.string().max(100).optional(),
  isCustomer: z.boolean().default(false),
  isSupplier: z.boolean().default(false),
});

export type ContactListItem = {
  id: string;
  name: string;
  afm: string | null;
  phone01: string | null;
  phone02: string | null;
  email: string | null;
  address: string | null;
  city: string | null;
  country: string | null;
  logo: string | null;
  isCustomer: boolean;
  isSupplier: boolean;
  createdAt: Date;
};

export async function getContacts(filter: "customer" | "supplier" | "all" = "all"): Promise<ContactListItem[]> {
  await auth();
  const where =
    filter === "customer"
      ? { isCustomer: true }
      : filter === "supplier"
        ? { isSupplier: true }
        : {};
  return prisma.contact.findMany({
    where,
    orderBy: { name: "asc" },
  });
}

export type ContactResult = { ok: true } | { ok: false; error: string };

export async function createContact(
  formData: FormData,
  logoUrl?: string | null
): Promise<ContactResult> {
  await auth();
  const raw = {
    name: formData.get("name") ?? "",
    afm: formData.get("afm") ?? undefined,
    phone01: formData.get("phone01") ?? undefined,
    phone02: formData.get("phone02") ?? undefined,
    email: formData.get("email") ?? undefined,
    address: formData.get("address") ?? undefined,
    city: formData.get("city") ?? undefined,
    country: formData.get("country") ?? undefined,
    isCustomer: formData.get("isCustomer") === "true",
    isSupplier: formData.get("isSupplier") === "true",
  };
  const parsed = contactSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: parsed.error.issues.map((e: { message: string }) => e.message).join(" ") };

  try {
    await prisma.contact.create({
      data: {
        ...parsed.data,
        email: parsed.data.email || undefined,
        logo: logoUrl || undefined,
      },
    });
    revalidatePath("/dashboard/customers");
    revalidatePath("/dashboard/suppliers");
    return { ok: true };
  } catch (e) {
    console.error(e);
    return { ok: false, error: "Failed to create contact" };
  }
}

export async function updateContact(
  id: string,
  formData: FormData,
  logoUrl?: string | null
): Promise<ContactResult> {
  await auth();
  const raw = {
    name: formData.get("name") ?? "",
    afm: formData.get("afm") ?? undefined,
    phone01: formData.get("phone01") ?? undefined,
    phone02: formData.get("phone02") ?? undefined,
    email: formData.get("email") ?? undefined,
    address: formData.get("address") ?? undefined,
    city: formData.get("city") ?? undefined,
    country: formData.get("country") ?? undefined,
    isCustomer: formData.get("isCustomer") === "true",
    isSupplier: formData.get("isSupplier") === "true",
  };
  const parsed = contactSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: parsed.error.issues.map((e: { message: string }) => e.message).join(" ") };

  try {
    const data: Record<string, unknown> = {
      ...parsed.data,
      email: parsed.data.email || null,
    };
    if (logoUrl !== undefined) data.logo = logoUrl || null;
    await prisma.contact.update({ where: { id }, data });
    revalidatePath("/dashboard/customers");
    revalidatePath("/dashboard/suppliers");
    return { ok: true };
  } catch (e) {
    console.error(e);
    return { ok: false, error: "Failed to update contact" };
  }
}

export async function deleteContact(id: string): Promise<ContactResult> {
  await auth();
  try {
    await prisma.contact.delete({ where: { id } });
    revalidatePath("/dashboard/customers");
    revalidatePath("/dashboard/suppliers");
    return { ok: true };
  } catch (e) {
    console.error(e);
    return { ok: false, error: "Failed to delete contact" };
  }
}
