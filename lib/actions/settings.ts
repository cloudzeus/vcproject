"use server";

import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const smtpSchema = z.object({
  host: z.string().max(255).optional(),
  port: z.number().int().min(1).max(65535).optional().nullable(),
  secure: z.boolean().default(false),
  user: z.string().max(255).optional(),
  password: z.string().max(1000).optional(),
  fromName: z.string().max(255).optional(),
  fromEmail: z.string().email().optional().or(z.literal("")),
  replyTo: z.string().email().optional().or(z.literal("")),
});

const companySchema = z.object({
  name: z.string().max(255).optional(),
  email: z.string().email().optional().or(z.literal("")),
  website: z.string().url().optional().or(z.literal("")),
  afm: z.string().max(80).optional(),
  phone: z.string().max(80).optional(),
  address: z.string().max(500).optional(),
  city: z.string().max(120).optional(),
  country: z.string().max(120).optional(),
  logoUrl: z.string().url().optional().or(z.literal("")),
  emailFooterNote: z.string().max(2000).optional(),
});

const notificationsSchema = z.object({
  notifyOnTaskCompleted: z.boolean().default(true),
  notifyOnTaskStatusChanged: z.boolean().default(true),
  notifyTaskAssignee: z.boolean().default(true),
  notifyProjectAssignedTo: z.boolean().default(true),
  notifyProjectAssignee: z.boolean().default(false),
  notifyAdmins: z.boolean().default(false),
  notificationDigest: z.enum(["instant", "hourly", "daily"]).default("instant"),
});

export type SettingsResult = { ok: true } | { ok: false; error: string };

export type AppSettingsView = {
  id: string;
  smtp: {
    host: string;
    port: string;
    secure: boolean;
    user: string;
    password: string;
    fromName: string;
    fromEmail: string;
    replyTo: string;
  };
  company: {
    name: string;
    email: string;
    website: string;
    afm: string;
    phone: string;
    address: string;
    city: string;
    country: string;
    logoUrl: string;
    emailFooterNote: string;
  };
  notifications: {
    notifyOnTaskCompleted: boolean;
    notifyOnTaskStatusChanged: boolean;
    notifyTaskAssignee: boolean;
    notifyProjectAssignedTo: boolean;
    notifyProjectAssignee: boolean;
    notifyAdmins: boolean;
    notificationDigest: "instant" | "hourly" | "daily";
  };
};

async function ensureSettings() {
  return prisma.appSetting.upsert({
    where: { key: "main" },
    create: { key: "main" },
    update: {},
    include: { notificationRecipients: true },
  });
}

export async function getAppSettings(): Promise<AppSettingsView> {
  await auth();
  const settings = await ensureSettings();

  return {
    id: settings.id,
    smtp: {
      host: settings.smtpHost ?? "",
      port: settings.smtpPort ? String(settings.smtpPort) : "",
      secure: settings.smtpSecure,
      user: settings.smtpUser ?? "",
      password: settings.smtpPassword ?? "",
      fromName: settings.smtpFromName ?? "",
      fromEmail: settings.smtpFromEmail ?? "",
      replyTo: settings.smtpReplyTo ?? "",
    },
    company: {
      name: settings.companyName ?? "",
      email: settings.companyEmail ?? "",
      website: settings.companyWebsite ?? "",
      afm: settings.companyAfm ?? "",
      phone: settings.companyPhone ?? "",
      address: settings.companyAddress ?? "",
      city: settings.companyCity ?? "",
      country: settings.companyCountry ?? "",
      logoUrl: settings.companyLogoUrl ?? "",
      emailFooterNote: settings.emailFooterNote ?? "",
    },
    notifications: {
      notifyOnTaskCompleted: settings.notifyOnTaskCompleted,
      notifyOnTaskStatusChanged: settings.notifyOnTaskStatusChanged,
      notifyTaskAssignee: settings.notifyTaskAssignee,
      notifyProjectAssignedTo: settings.notifyProjectAssignedTo,
      notifyProjectAssignee: settings.notifyProjectAssignee,
      notifyAdmins: settings.notifyAdmins,
      notificationDigest: (settings.notificationDigest as "instant" | "hourly" | "daily") ?? "instant",
    },
  };
}

export async function saveSmtpSettings(formData: FormData): Promise<SettingsResult> {
  await auth();
  const raw = {
    host: String(formData.get("host") ?? ""),
    port: formData.get("port") ? Number(formData.get("port")) : null,
    secure: String(formData.get("secure") ?? "false") === "true",
    user: String(formData.get("user") ?? ""),
    password: String(formData.get("password") ?? ""),
    fromName: String(formData.get("fromName") ?? ""),
    fromEmail: String(formData.get("fromEmail") ?? ""),
    replyTo: String(formData.get("replyTo") ?? ""),
  };

  const parsed = smtpSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues.map((i) => i.message).join(" ") };
  }

  try {
    await prisma.appSetting.upsert({
      where: { key: "main" },
      create: {
        key: "main",
        smtpHost: parsed.data.host || undefined,
        smtpPort: parsed.data.port ?? undefined,
        smtpSecure: parsed.data.secure,
        smtpUser: parsed.data.user || undefined,
        smtpPassword: parsed.data.password || undefined,
        smtpFromName: parsed.data.fromName || undefined,
        smtpFromEmail: parsed.data.fromEmail || undefined,
        smtpReplyTo: parsed.data.replyTo || undefined,
      },
      update: {
        smtpHost: parsed.data.host || null,
        smtpPort: parsed.data.port ?? null,
        smtpSecure: parsed.data.secure,
        smtpUser: parsed.data.user || null,
        smtpPassword: parsed.data.password || null,
        smtpFromName: parsed.data.fromName || null,
        smtpFromEmail: parsed.data.fromEmail || null,
        smtpReplyTo: parsed.data.replyTo || null,
      },
    });
    revalidatePath("/dashboard/settings");
    return { ok: true };
  } catch (e) {
    console.error(e);
    return { ok: false, error: "Failed to save SMTP settings" };
  }
}

export async function saveCompanySettings(formData: FormData): Promise<SettingsResult> {
  await auth();
  const raw = {
    name: String(formData.get("name") ?? ""),
    email: String(formData.get("email") ?? ""),
    website: String(formData.get("website") ?? ""),
    afm: String(formData.get("afm") ?? ""),
    phone: String(formData.get("phone") ?? ""),
    address: String(formData.get("address") ?? ""),
    city: String(formData.get("city") ?? ""),
    country: String(formData.get("country") ?? ""),
    logoUrl: String(formData.get("logoUrl") ?? ""),
    emailFooterNote: String(formData.get("emailFooterNote") ?? ""),
  };

  const parsed = companySchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues.map((i) => i.message).join(" ") };
  }

  try {
    await prisma.appSetting.upsert({
      where: { key: "main" },
      create: {
        key: "main",
        companyName: parsed.data.name || undefined,
        companyEmail: parsed.data.email || undefined,
        companyWebsite: parsed.data.website || undefined,
        companyAfm: parsed.data.afm || undefined,
        companyPhone: parsed.data.phone || undefined,
        companyAddress: parsed.data.address || undefined,
        companyCity: parsed.data.city || undefined,
        companyCountry: parsed.data.country || undefined,
        companyLogoUrl: parsed.data.logoUrl || undefined,
        emailFooterNote: parsed.data.emailFooterNote || undefined,
      },
      update: {
        companyName: parsed.data.name || null,
        companyEmail: parsed.data.email || null,
        companyWebsite: parsed.data.website || null,
        companyAfm: parsed.data.afm || null,
        companyPhone: parsed.data.phone || null,
        companyAddress: parsed.data.address || null,
        companyCity: parsed.data.city || null,
        companyCountry: parsed.data.country || null,
        companyLogoUrl: parsed.data.logoUrl || null,
        emailFooterNote: parsed.data.emailFooterNote || null,
      },
    });
    revalidatePath("/dashboard/settings");
    return { ok: true };
  } catch (e) {
    console.error(e);
    return { ok: false, error: "Failed to save company settings" };
  }
}

export async function saveNotificationSettings(formData: FormData): Promise<SettingsResult> {
  await auth();
  const raw = {
    notifyOnTaskCompleted: String(formData.get("notifyOnTaskCompleted") ?? "true") === "true",
    notifyOnTaskStatusChanged: String(formData.get("notifyOnTaskStatusChanged") ?? "true") === "true",
    notifyTaskAssignee: String(formData.get("notifyTaskAssignee") ?? "true") === "true",
    notifyProjectAssignedTo: String(formData.get("notifyProjectAssignedTo") ?? "true") === "true",
    notifyProjectAssignee: String(formData.get("notifyProjectAssignee") ?? "false") === "true",
    notifyAdmins: String(formData.get("notifyAdmins") ?? "false") === "true",
    notificationDigest: (String(formData.get("notificationDigest") ?? "instant") || "instant") as
      | "instant"
      | "hourly"
      | "daily",
  };

  const parsed = notificationsSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues.map((i) => i.message).join(" ") };
  }

  try {
    const settings = await ensureSettings();

    await prisma.appSetting.update({
      where: { id: settings.id },
      data: {
        notifyOnTaskCompleted: parsed.data.notifyOnTaskCompleted,
        notifyOnTaskStatusChanged: parsed.data.notifyOnTaskStatusChanged,
        notifyTaskAssignee: parsed.data.notifyTaskAssignee,
        notifyProjectAssignedTo: parsed.data.notifyProjectAssignedTo,
        notifyProjectAssignee: parsed.data.notifyProjectAssignee,
        notifyAdmins: parsed.data.notifyAdmins,
        notificationDigest: parsed.data.notificationDigest,
      },
    });

    revalidatePath("/dashboard/settings");
    return { ok: true };
  } catch (e) {
    console.error(e);
    return { ok: false, error: "Failed to save notification settings" };
  }
}
