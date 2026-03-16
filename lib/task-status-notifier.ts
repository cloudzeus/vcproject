import nodemailer from "nodemailer";
import { prisma } from "@/lib/db";

function statusLabel(status: string): string {
  return status.replace(/_/g, " ").replace(/\b\w/g, (m) => m.toUpperCase());
}

export async function notifyTaskStatusChange(options: {
  taskId: string;
  previousStatus: string;
  newStatus: string;
}) {
  const { taskId, previousStatus, newStatus } = options;
  if (previousStatus === newStatus) return;

  const settings = await prisma.appSetting.findUnique({
    where: { key: "main" },
  });
  if (!settings) return;
  if (!settings.smtpHost || !settings.smtpPort || !settings.smtpFromEmail) return;

  const isCompletedEvent = newStatus === "completed";
  const shouldNotify = isCompletedEvent
    ? settings.notifyOnTaskCompleted
    : settings.notifyOnTaskStatusChanged;
  if (!shouldNotify) return;

  const task = await prisma.projectTask.findUnique({
    where: { id: taskId },
    include: {
      assignedTo: { select: { email: true } },
      project: {
        select: {
          name: true,
          assignedTo: { select: { email: true } },
          assignee: { select: { email: true } },
        },
      },
    },
  });
  if (!task) return;

  const recipientEmails = new Set<string>();
  if (settings.notifyTaskAssignee && task.assignedTo?.email) {
    recipientEmails.add(task.assignedTo.email);
  }
  if (settings.notifyProjectAssignedTo && task.project.assignedTo?.email) {
    recipientEmails.add(task.project.assignedTo.email);
  }
  if (settings.notifyProjectAssignee && task.project.assignee?.email) {
    recipientEmails.add(task.project.assignee.email);
  }
  if (settings.notifyAdmins) {
    const admins = await prisma.user.findMany({
      where: { role: "admin", email: { not: null } },
      select: { email: true },
    });
    admins.forEach((admin) => {
      if (admin.email) recipientEmails.add(admin.email);
    });
  }
  if (recipientEmails.size === 0) return;

  const transporter = nodemailer.createTransport({
    host: settings.smtpHost,
    port: settings.smtpPort,
    secure: settings.smtpSecure,
    auth: settings.smtpUser
      ? { user: settings.smtpUser, pass: settings.smtpPassword ?? "" }
      : undefined,
  });

  const subject = `[${settings.companyName || "Cloud Organizer"}] Task "${task.title}" is now ${statusLabel(newStatus)}`;
  const logo = settings.companyLogoUrl
    ? `<p style="margin:0 0 12px"><img src="${settings.companyLogoUrl}" alt="Logo" style="max-height:48px"/></p>`
    : "";
  const html = `
    <div style="font-family:Arial,sans-serif;line-height:1.5;color:#111827">
      ${logo}
      <h2 style="margin:0 0 8px">Task status updated</h2>
      <p style="margin:0 0 4px"><strong>Project:</strong> ${task.project.name}</p>
      <p style="margin:0 0 4px"><strong>Task:</strong> ${task.title}</p>
      <p style="margin:0 0 4px"><strong>Previous status:</strong> ${statusLabel(previousStatus)}</p>
      <p style="margin:0 0 16px"><strong>New status:</strong> ${statusLabel(newStatus)}</p>
      ${
        settings.emailFooterNote
          ? `<p style="margin:16px 0 0;color:#4b5563">${settings.emailFooterNote}</p>`
          : ""
      }
    </div>
  `;

  await transporter.sendMail({
    from: settings.smtpFromName
      ? `"${settings.smtpFromName}" <${settings.smtpFromEmail}>`
      : settings.smtpFromEmail,
    to: Array.from(recipientEmails).join(","),
    replyTo: settings.smtpReplyTo || undefined,
    subject,
    html,
  });
}
