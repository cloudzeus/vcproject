"use server";

import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { z } from "zod";
import bcrypt from "bcryptjs";

const userSchema = z.object({
  name: z.string().min(1).max(200),
  email: z.string().email(),
  password: z.string().min(6).optional().or(z.literal("")),
  role: z.enum(["user", "admin"]).default("user"),
  departmentId: z.string().optional().nullable(),
  phone: z.string().max(50).optional(),
  workPhone: z.string().max(50).optional(),
  mobileNumber: z.string().max(50).optional(),
  address: z.string().max(500).optional(),
  zip: z.string().max(20).optional(),
  city: z.string().max(100).optional(),
  country: z.string().max(100).optional(),
});

export type UserListItem = {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
  avatar: string | null;
  image: string | null;
  departmentId: string | null;
  departmentName: string | null;
  phone: string | null;
  workPhone: string | null;
  mobileNumber: string | null;
  address: string | null;
  zip: string | null;
  city: string | null;
  country: string | null;
  createdAt: Date;
};

export async function getUsers(): Promise<UserListItem[]> {
  await auth();
  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      avatar: true,
      image: true,
      departmentId: true,
      department: { select: { name: true } },
      phone: true,
      workPhone: true,
      mobileNumber: true,
      address: true,
      zip: true,
      city: true,
      country: true,
      createdAt: true,
    },
  });
  return users.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    avatar: u.avatar,
    image: u.image,
    departmentId: u.departmentId,
    departmentName: u.department?.name ?? null,
    phone: u.phone,
    workPhone: u.workPhone,
    mobileNumber: u.mobileNumber,
    address: u.address,
    zip: u.zip,
    city: u.city,
    country: u.country,
    createdAt: u.createdAt,
  }));
}

export async function getUserById(id: string) {
  await auth();
  return prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      avatar: true,
      image: true,
      departmentId: true,
      phone: true,
      workPhone: true,
      mobileNumber: true,
      address: true,
      zip: true,
      city: true,
      country: true,
    },
  });
}

export type UserUpdateResult = { ok: true } | { ok: false; error: string };

export async function createUser(formData: FormData): Promise<UserUpdateResult> {
  const session = await auth();
  if (!session?.user) return { ok: false, error: "Unauthorized" };

  const raw = {
    name: formData.get("name") ?? "",
    email: formData.get("email") ?? "",
    password: formData.get("password") ?? "",
    role: formData.get("role") ?? "user",
    departmentId: formData.get("departmentId") || null,
    phone: formData.get("phone") ?? undefined,
    workPhone: formData.get("workPhone") ?? undefined,
    mobileNumber: formData.get("mobileNumber") ?? undefined,
    address: formData.get("address") ?? undefined,
    zip: formData.get("zip") ?? undefined,
    city: formData.get("city") ?? undefined,
    country: formData.get("country") ?? undefined,
  };
  const parsed = userSchema.safeParse({
    ...raw,
    departmentId: raw.departmentId === "" ? null : raw.departmentId,
  });
  if (!parsed.success) {
    const msg = parsed.error.issues.map((e: { message: string }) => e.message).join(" ");
    return { ok: false, error: msg };
  }

  const existing = await prisma.user.findUnique({
    where: { email: parsed.data.email },
  });
  if (existing) return { ok: false, error: "Email already in use" };

  const hashedPassword = parsed.data.password
    ? await bcrypt.hash(parsed.data.password, 10)
    : undefined;
  if (!hashedPassword) return { ok: false, error: "Password is required for new users" };

  try {
    await prisma.user.create({
      data: {
        name: parsed.data.name,
        email: parsed.data.email,
        password: hashedPassword,
        role: parsed.data.role,
        departmentId: parsed.data.departmentId ?? undefined,
        phone: parsed.data.phone,
        workPhone: parsed.data.workPhone,
        mobileNumber: parsed.data.mobileNumber,
        address: parsed.data.address,
        zip: parsed.data.zip,
        city: parsed.data.city,
        country: parsed.data.country,
      },
    });
    return { ok: true };
  } catch (e) {
    console.error(e);
    return { ok: false, error: "Failed to create user" };
  }
}

export async function updateUser(
  id: string,
  formData: FormData,
  avatarUrl?: string | null
): Promise<UserUpdateResult> {
  const session = await auth();
  if (!session?.user) return { ok: false, error: "Unauthorized" };

  const raw = {
    name: formData.get("name") ?? "",
    email: formData.get("email") ?? "",
    password: formData.get("password") ?? "",
    role: formData.get("role") ?? "user",
    departmentId: formData.get("departmentId") || null,
    phone: formData.get("phone") ?? undefined,
    workPhone: formData.get("workPhone") ?? undefined,
    mobileNumber: formData.get("mobileNumber") ?? undefined,
    address: formData.get("address") ?? undefined,
    zip: formData.get("zip") ?? undefined,
    city: formData.get("city") ?? undefined,
    country: formData.get("country") ?? undefined,
  };
  const parsed = userSchema.safeParse({
    ...raw,
    departmentId: raw.departmentId === "" ? null : raw.departmentId,
  });
  if (!parsed.success) {
    const msg = parsed.error.issues.map((e: { message: string }) => e.message).join(" ");
    return { ok: false, error: msg };
  }

  const existing = await prisma.user.findUnique({ where: { id } });
  if (!existing) return { ok: false, error: "User not found" };

  const emailTaken = await prisma.user.findFirst({
    where: { email: parsed.data.email, NOT: { id } },
  });
  if (emailTaken) return { ok: false, error: "Email already in use" };

  const updateData: Parameters<typeof prisma.user.update>[0]["data"] = {
    name: parsed.data.name,
    email: parsed.data.email,
    role: parsed.data.role,
    departmentId: parsed.data.departmentId ?? null,
    phone: parsed.data.phone,
    workPhone: parsed.data.workPhone,
    mobileNumber: parsed.data.mobileNumber,
    address: parsed.data.address,
    zip: parsed.data.zip,
    city: parsed.data.city,
    country: parsed.data.country,
  };
  if (parsed.data.password && parsed.data.password.length >= 6) {
    updateData.password = await bcrypt.hash(parsed.data.password, 10);
  }
  if (avatarUrl && typeof avatarUrl === "string" && avatarUrl.length > 0) {
    updateData.avatar = avatarUrl;
  }

  try {
    await prisma.user.update({
      where: { id },
      data: updateData,
    });
    return { ok: true };
  } catch (e) {
    console.error(e);
    return { ok: false, error: "Failed to update user" };
  }
}

export async function deleteUser(id: string): Promise<UserUpdateResult> {
  await auth();
  try {
    await prisma.user.delete({ where: { id } });
    return { ok: true };
  } catch (e) {
    console.error(e);
    return { ok: false, error: "Failed to delete user" };
  }
}
