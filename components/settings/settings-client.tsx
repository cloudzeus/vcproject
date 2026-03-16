"use client";

import { useState } from "react";
import { Bell, Building2, CheckCircle2, Loader2, Mail, Sparkles, Upload } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { AppSettingsView } from "@/lib/actions/settings";
import {
  saveCompanySettings,
  saveNotificationSettings,
  saveSmtpSettings,
} from "@/lib/actions/settings";

type Props = {
  settings: AppSettingsView;
};

function ToggleSelect({
  id,
  value,
  onChange,
}: {
  id: string;
  value: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <Select id={id} value={value ? "true" : "false"} onValueChange={(v) => onChange(v === "true")}>
      <option value="true">Enabled</option>
      <option value="false">Disabled</option>
    </Select>
  );
}

export function SettingsClient({ settings }: Props) {
  const [smtp, setSmtp] = useState(settings.smtp);
  const [company, setCompany] = useState(settings.company);
  const [notifications, setNotifications] = useState(settings.notifications);
  const [smtpPending, setSmtpPending] = useState(false);
  const [companyPending, setCompanyPending] = useState(false);
  const [notificationsPending, setNotificationsPending] = useState(false);
  const [smtpMsg, setSmtpMsg] = useState<string | null>(null);
  const [companyMsg, setCompanyMsg] = useState<string | null>(null);
  const [notificationsMsg, setNotificationsMsg] = useState<string | null>(null);

  async function submitSmtp(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSmtpPending(true);
    setSmtpMsg(null);
    const fd = new FormData();
    fd.set("host", smtp.host);
    fd.set("port", smtp.port);
    fd.set("secure", String(smtp.secure));
    fd.set("user", smtp.user);
    fd.set("password", smtp.password);
    fd.set("fromName", smtp.fromName);
    fd.set("fromEmail", smtp.fromEmail);
    fd.set("replyTo", smtp.replyTo);
    const res = await saveSmtpSettings(fd);
    setSmtpPending(false);
    setSmtpMsg(res.ok ? "SMTP settings saved." : res.error);
  }

  async function submitCompany(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setCompanyPending(true);
    setCompanyMsg(null);
    const fd = new FormData();
    fd.set("name", company.name);
    fd.set("email", company.email);
    fd.set("website", company.website);
    fd.set("afm", company.afm);
    fd.set("phone", company.phone);
    fd.set("address", company.address);
    fd.set("city", company.city);
    fd.set("country", company.country);
    fd.set("logoUrl", company.logoUrl);
    fd.set("emailFooterNote", company.emailFooterNote);
    const res = await saveCompanySettings(fd);
    setCompanyPending(false);
    setCompanyMsg(res.ok ? "Company details saved." : res.error);
  }

  async function submitNotifications(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setNotificationsPending(true);
    setNotificationsMsg(null);
    const fd = new FormData();
    fd.set("notifyOnTaskCompleted", String(notifications.notifyOnTaskCompleted));
    fd.set("notifyOnTaskStatusChanged", String(notifications.notifyOnTaskStatusChanged));
    fd.set("notifyTaskAssignee", String(notifications.notifyTaskAssignee));
    fd.set("notifyProjectAssignedTo", String(notifications.notifyProjectAssignedTo));
    fd.set("notifyProjectAssignee", String(notifications.notifyProjectAssignee));
    fd.set("notifyAdmins", String(notifications.notifyAdmins));
    fd.set("notificationDigest", notifications.notificationDigest);
    const res = await saveNotificationSettings(fd);
    setNotificationsPending(false);
    setNotificationsMsg(res.ok ? "Notification settings saved." : res.error);
  }

  return (
    <Tabs defaultValue="smtp" className="space-y-6">
      <TabsList className="h-11 w-full justify-start gap-1 rounded-xl border border-border bg-muted/40 p-1">
        <TabsTrigger value="smtp" className="gap-2">
          <Mail className="size-4" />
          SMTP
        </TabsTrigger>
        <TabsTrigger value="company" className="gap-2">
          <Building2 className="size-4" />
          Company
        </TabsTrigger>
        <TabsTrigger value="notifications" className="gap-2">
          <Bell className="size-4" />
          Notifications
        </TabsTrigger>
      </TabsList>

      <TabsContent value="smtp">
        <Card className="overflow-hidden border-border shadow-sm">
          <div className="h-1.5 bg-linear-to-r from-blue-500 via-cyan-500 to-indigo-500" />
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Mail className="size-4 text-blue-500" />
              SMTP Settings
            </CardTitle>
            <CardDescription>
              Configure mail server used for task status notifications.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={submitSmtp} className="grid gap-4">
              {smtpMsg && (
                <p className="rounded-md border border-blue-500/20 bg-blue-500/10 px-3 py-2 text-sm text-blue-700">
                  {smtpMsg}
                </p>
              )}
              <div className="grid gap-2 sm:grid-cols-3">
                <div className="grid gap-2 sm:col-span-2">
                  <Label htmlFor="smtp-host">SMTP Host</Label>
                  <Input
                    id="smtp-host"
                    value={smtp.host}
                    onChange={(e) => setSmtp((s) => ({ ...s, host: e.target.value }))}
                    placeholder="smtp.example.com"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="smtp-port">Port</Label>
                  <Input
                    id="smtp-port"
                    type="number"
                    value={smtp.port}
                    onChange={(e) => setSmtp((s) => ({ ...s, port: e.target.value }))}
                    placeholder="587"
                  />
                </div>
              </div>
              <div className="grid gap-2 sm:grid-cols-3">
                <div className="grid gap-2">
                  <Label htmlFor="smtp-secure">Security</Label>
                  <Select
                    id="smtp-secure"
                    value={smtp.secure ? "true" : "false"}
                    onValueChange={(v) => setSmtp((s) => ({ ...s, secure: v === "true" }))}
                  >
                    <option value="false">TLS/STARTTLS</option>
                    <option value="true">SSL</option>
                  </Select>
                </div>
                <div className="grid gap-2 sm:col-span-2">
                  <Label htmlFor="smtp-user">SMTP Username</Label>
                  <Input
                    id="smtp-user"
                    value={smtp.user}
                    onChange={(e) => setSmtp((s) => ({ ...s, user: e.target.value }))}
                    placeholder="mailer@example.com"
                  />
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="smtp-pass">SMTP Password</Label>
                <Input
                  id="smtp-pass"
                  type="password"
                  value={smtp.password}
                  onChange={(e) => setSmtp((s) => ({ ...s, password: e.target.value }))}
                  placeholder="App password or SMTP password"
                />
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <div className="grid gap-2">
                  <Label htmlFor="smtp-from-name">From Name</Label>
                  <Input
                    id="smtp-from-name"
                    value={smtp.fromName}
                    onChange={(e) => setSmtp((s) => ({ ...s, fromName: e.target.value }))}
                    placeholder="Cloud Organizer"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="smtp-from-email">From Email</Label>
                  <Input
                    id="smtp-from-email"
                    value={smtp.fromEmail}
                    onChange={(e) => setSmtp((s) => ({ ...s, fromEmail: e.target.value }))}
                    placeholder="noreply@example.com"
                  />
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="smtp-reply-to">Reply-To</Label>
                <Input
                  id="smtp-reply-to"
                  value={smtp.replyTo}
                  onChange={(e) => setSmtp((s) => ({ ...s, replyTo: e.target.value }))}
                  placeholder="support@example.com"
                />
              </div>
              <div className="flex justify-end">
                <Button type="submit" disabled={smtpPending}>
                  {smtpPending && <Loader2 className="size-4 animate-spin" />}
                  Save SMTP
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="company">
        <Card className="overflow-hidden border-border shadow-sm">
          <div className="h-1.5 bg-linear-to-r from-emerald-500 via-teal-500 to-lime-500" />
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="size-4 text-emerald-500" />
              Company Details for Email Branding
            </CardTitle>
            <CardDescription>
              These details are used in email notifications and signatures.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={submitCompany} className="grid gap-4">
              {companyMsg && (
                <p className="rounded-md border border-emerald-500/20 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-700">
                  {companyMsg}
                </p>
              )}
              <div className="grid gap-2">
                <Label>Logo for Emails</Label>
                <div className="flex flex-col gap-3 rounded-xl border border-border bg-muted/20 p-3 sm:flex-row sm:items-center">
                  {company.logoUrl ? (
                    <img
                      src={company.logoUrl}
                      alt="Company logo"
                      className="h-14 w-auto rounded-md border border-border object-contain bg-white p-1"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="flex h-14 w-28 items-center justify-center rounded-md border border-dashed border-border text-xs text-muted-foreground">
                      No logo
                    </div>
                  )}
                  <div className="flex-1 space-y-2">
                    <Input
                      value={company.logoUrl}
                      onChange={(e) =>
                        setCompany((s) => ({ ...s, logoUrl: e.target.value }))
                      }
                      placeholder="Logo URL"
                    />
                    <Label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-input px-3 py-2 text-sm hover:bg-muted">
                      <Upload className="size-4" />
                      Upload logo
                      <input
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const uploadForm = new FormData();
                          uploadForm.set("file", file);
                          uploadForm.set("folder", "settings");
                          const res = await fetch("/api/upload-image", {
                            method: "POST",
                            body: uploadForm,
                          });
                          if (!res.ok) {
                            alert("Logo upload failed");
                            return;
                          }
                          const json = (await res.json()) as { url: string };
                          setCompany((s) => ({ ...s, logoUrl: json.url }));
                        }}
                      />
                    </Label>
                  </div>
                </div>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <div className="grid gap-2">
                  <Label htmlFor="company-name">Company Name</Label>
                  <Input
                    id="company-name"
                    value={company.name}
                    onChange={(e) => setCompany((s) => ({ ...s, name: e.target.value }))}
                    placeholder="Acme Ltd."
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="company-email">Company Email</Label>
                  <Input
                    id="company-email"
                    value={company.email}
                    onChange={(e) => setCompany((s) => ({ ...s, email: e.target.value }))}
                    placeholder="info@acme.com"
                  />
                </div>
              </div>
              <div className="grid gap-2 sm:grid-cols-3">
                <div className="grid gap-2 sm:col-span-2">
                  <Label htmlFor="company-website">Website</Label>
                  <Input
                    id="company-website"
                    value={company.website}
                    onChange={(e) =>
                      setCompany((s) => ({ ...s, website: e.target.value }))
                    }
                    placeholder="https://acme.com"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="company-afm">AFM / Tax ID</Label>
                  <Input
                    id="company-afm"
                    value={company.afm}
                    onChange={(e) => setCompany((s) => ({ ...s, afm: e.target.value }))}
                  />
                </div>
              </div>
              <div className="grid gap-2 sm:grid-cols-3">
                <div className="grid gap-2">
                  <Label htmlFor="company-phone">Phone</Label>
                  <Input
                    id="company-phone"
                    value={company.phone}
                    onChange={(e) => setCompany((s) => ({ ...s, phone: e.target.value }))}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="company-city">City</Label>
                  <Input
                    id="company-city"
                    value={company.city}
                    onChange={(e) => setCompany((s) => ({ ...s, city: e.target.value }))}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="company-country">Country</Label>
                  <Input
                    id="company-country"
                    value={company.country}
                    onChange={(e) =>
                      setCompany((s) => ({ ...s, country: e.target.value }))
                    }
                  />
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="company-address">Address</Label>
                <Textarea
                  id="company-address"
                  value={company.address}
                  onChange={(e) => setCompany((s) => ({ ...s, address: e.target.value }))}
                  rows={2}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="company-footer">Email Footer Note</Label>
                <Textarea
                  id="company-footer"
                  value={company.emailFooterNote}
                  onChange={(e) =>
                    setCompany((s) => ({ ...s, emailFooterNote: e.target.value }))
                  }
                  rows={3}
                  placeholder="Thank you for working with us."
                />
              </div>
              <div className="flex justify-end">
                <Button type="submit" disabled={companyPending}>
                  {companyPending && <Loader2 className="size-4 animate-spin" />}
                  Save Company Details
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="notifications">
        <div className="grid gap-4 xl:grid-cols-3">
          <Card className="overflow-hidden border-border shadow-sm xl:col-span-2">
            <div className="h-1.5 bg-linear-to-r from-violet-500 via-fuchsia-500 to-pink-500" />
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell className="size-4 text-violet-500" />
                Notification Rules
              </CardTitle>
              <CardDescription>
                Professional rule-based notifications. No personal recipient lists.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={submitNotifications} className="grid gap-4">
                {notificationsMsg && (
                  <p className="rounded-md border border-violet-500/20 bg-violet-500/10 px-3 py-2 text-sm text-violet-700">
                    {notificationsMsg}
                  </p>
                )}
                <div className="grid gap-2 sm:grid-cols-3">
                  <div className="grid gap-2 sm:col-span-2">
                    <Label htmlFor="digest">Delivery Mode</Label>
                    <Select
                      id="digest"
                      value={notifications.notificationDigest}
                      onValueChange={(v) =>
                        setNotifications((s) => ({
                          ...s,
                          notificationDigest: v as "instant" | "hourly" | "daily",
                        }))
                      }
                    >
                      <option value="instant">Instant</option>
                      <option value="hourly">Hourly digest</option>
                      <option value="daily">Daily digest</option>
                    </Select>
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="notify-completed">Task Completed Event</Label>
                    <ToggleSelect
                      id="notify-completed"
                      value={notifications.notifyOnTaskCompleted}
                      onChange={(v) =>
                        setNotifications((s) => ({ ...s, notifyOnTaskCompleted: v }))
                      }
                    />
                  </div>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="notify-status-change">Task Status Change</Label>
                  <ToggleSelect
                    id="notify-status-change"
                    value={notifications.notifyOnTaskStatusChanged}
                    onChange={(v) =>
                      setNotifications((s) => ({
                        ...s,
                        notifyOnTaskStatusChanged: v,
                      }))
                    }
                  />
                </div>

                <div className="space-y-3 rounded-xl border border-violet-500/20 bg-violet-500/5 p-4">
                  <Label className="text-violet-700">Who receives notifications</Label>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-2 rounded-lg border border-border bg-background p-3">
                      <Label htmlFor="notify-task-assignee">Task Assignee</Label>
                      <ToggleSelect
                        id="notify-task-assignee"
                        value={notifications.notifyTaskAssignee}
                        onChange={(v) =>
                          setNotifications((s) => ({ ...s, notifyTaskAssignee: v }))
                        }
                      />
                    </div>
                    <div className="space-y-2 rounded-lg border border-border bg-background p-3">
                      <Label htmlFor="notify-project-assigned">Project Assigned To</Label>
                      <ToggleSelect
                        id="notify-project-assigned"
                        value={notifications.notifyProjectAssignedTo}
                        onChange={(v) =>
                          setNotifications((s) => ({
                            ...s,
                            notifyProjectAssignedTo: v,
                          }))
                        }
                      />
                    </div>
                    <div className="space-y-2 rounded-lg border border-border bg-background p-3">
                      <Label htmlFor="notify-project-assignee">Project Assignee</Label>
                      <ToggleSelect
                        id="notify-project-assignee"
                        value={notifications.notifyProjectAssignee}
                        onChange={(v) =>
                          setNotifications((s) => ({ ...s, notifyProjectAssignee: v }))
                        }
                      />
                    </div>
                    <div className="space-y-2 rounded-lg border border-border bg-background p-3">
                      <Label htmlFor="notify-admins">All Admins</Label>
                      <ToggleSelect
                        id="notify-admins"
                        value={notifications.notifyAdmins}
                        onChange={(v) =>
                          setNotifications((s) => ({ ...s, notifyAdmins: v }))
                        }
                      />
                    </div>
                  </div>
                </div>

                <div className="flex justify-end">
                  <Button type="submit" disabled={notificationsPending}>
                    {notificationsPending && <Loader2 className="size-4 animate-spin" />}
                    Save Notification Rules
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card className="overflow-hidden border-border shadow-sm">
            <div className="h-1.5 bg-linear-to-r from-amber-500 via-orange-500 to-rose-500" />
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Sparkles className="size-4 text-amber-500" />
                Overview
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="rounded-lg border border-border bg-muted/20 p-3">
                <p className="mb-2 text-xs font-semibold uppercase text-muted-foreground">
                  Active Delivery
                </p>
                <Badge variant="outline" className="capitalize">
                  {notifications.notificationDigest}
                </Badge>
              </div>
              <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/10 p-3">
                <p className="mb-1 text-xs font-semibold uppercase text-emerald-700">
                  Completed event
                </p>
                <p className="text-emerald-700">
                  {notifications.notifyOnTaskCompleted ? "Enabled" : "Disabled"}
                </p>
              </div>
              <div className="rounded-lg border border-blue-500/20 bg-blue-500/10 p-3">
                <p className="mb-1 text-xs font-semibold uppercase text-blue-700">
                  Status change event
                </p>
                <p className="text-blue-700">
                  {notifications.notifyOnTaskStatusChanged ? "Enabled" : "Disabled"}
                </p>
              </div>
              <div className="rounded-lg border border-violet-500/20 bg-violet-500/10 p-3">
                <p className="mb-1 text-xs font-semibold uppercase text-violet-700">
                  Recipient strategy
                </p>
                <ul className="space-y-1 text-violet-700">
                  <li className="flex items-center gap-1.5">
                    <CheckCircle2 className="size-3.5" />
                    Task assignee: {notifications.notifyTaskAssignee ? "On" : "Off"}
                  </li>
                  <li className="flex items-center gap-1.5">
                    <CheckCircle2 className="size-3.5" />
                    Project assigned to: {notifications.notifyProjectAssignedTo ? "On" : "Off"}
                  </li>
                  <li className="flex items-center gap-1.5">
                    <CheckCircle2 className="size-3.5" />
                    Project assignee: {notifications.notifyProjectAssignee ? "On" : "Off"}
                  </li>
                  <li className="flex items-center gap-1.5">
                    <CheckCircle2 className="size-3.5" />
                    Admins: {notifications.notifyAdmins ? "On" : "Off"}
                  </li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </div>
      </TabsContent>
    </Tabs>
  );
}
