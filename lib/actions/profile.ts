"use server";

import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { z } from "zod";

export type ProfileData = {
  name: string | null;
  email: string | null;
  image: string | null;
  avatar: string | null;
  updatedAt: Date | null;
  phone: string | null;
  workPhone: string | null;
  mobileNumber: string | null;
  address: string | null;
  zip: string | null;
  city: string | null;
  country: string | null;
};

export async function getProfile(): Promise<ProfileData | null> {
  const session = await auth();
  if (!session?.user?.id) return null;
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      name: true,
      email: true,
      image: true,
      avatar: true,
      updatedAt: true,
      phone: true,
      workPhone: true,
      mobileNumber: true,
      address: true,
      zip: true,
      city: true,
      country: true,
    },
  });
  return user;
}

const profileSchema = z.object({
  name: z.string().max(200).optional(),
  phone: z.string().max(50).optional(),
  workPhone: z.string().max(50).optional(),
  mobileNumber: z.string().max(50).optional(),
  address: z.string().max(500).optional(),
  zip: z.string().max(20).optional(),
  city: z.string().max(100).optional(),
  country: z.string().max(100).optional(),
});

export type ProfileUpdateResult = { ok: true } | { ok: false; error: string };

export async function updateProfile(
  formData: FormData,
  avatarUrl?: string | null
): Promise<ProfileUpdateResult> {
  const session = await auth();
  if (!session?.user?.id) {
    return { ok: false, error: "Unauthorized" };
  }

  const raw = {
    name: formData.get("name") ?? undefined,
    phone: formData.get("phone") ?? undefined,
    workPhone: formData.get("workPhone") ?? undefined,
    mobileNumber: formData.get("mobileNumber") ?? undefined,
    address: formData.get("address") ?? undefined,
    zip: formData.get("zip") ?? undefined,
    city: formData.get("city") ?? undefined,
    country: formData.get("country") ?? undefined,
  };

  const parsed = profileSchema.safeParse(raw);
  if (!parsed.success) {
    const err = parsed.error as { issues?: Array<{ message?: string }> };
    const issues = err.issues ?? [];
    const msg = issues.map((e) => e.message ?? "Invalid").join(" ") || "Invalid data";
    return { ok: false, error: msg };
  }

  const avatarValue =
    avatarUrl && typeof avatarUrl === "string" && avatarUrl.length > 0
      ? avatarUrl
      : undefined;

  try {
    await prisma.user.update({
      where: { id: session.user.id },
      data: {
        ...parsed.data,
        ...(avatarValue != null && { avatar: avatarValue }),
      },
    });
    revalidatePath("/dashboard");
    revalidatePath("/");
  } catch (e) {
    console.error("Profile update failed:", e);
    return { ok: false, error: "Failed to update profile" };
  }

  return { ok: true };
}
