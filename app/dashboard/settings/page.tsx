import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { Settings2 } from "lucide-react";
import { getAppSettings } from "@/lib/actions/settings";
import { SettingsClient } from "@/components/settings/settings-client";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const session = await auth();
  if (!session?.user) redirect("/");

  const settings = await getAppSettings();

  return (
    <div className="flex flex-1 flex-col gap-4">
      <div className="rounded-xl border border-border bg-gradient-to-r from-sky-500/10 via-violet-500/10 to-emerald-500/10 p-4">
        <div className="flex items-center gap-2">
          <Settings2 className="size-5 text-primary" />
          <h1 className="text-lg font-semibold">Settings</h1>
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage SMTP, company profile, and automatic notification recipients.
        </p>
      </div>
      <SettingsClient settings={settings} />
    </div>
  );
}
