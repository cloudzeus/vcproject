"use client";

import { useState } from "react";
import { useSession, signOut } from "next-auth/react";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { EditProfileForm } from "@/components/edit-profile-form";
import { LicenseDialog } from "@/components/license-dialog";
import { useRouter } from "next/navigation";
import { LogOut, UserCircle, Shield, ClipboardList } from "lucide-react";
import type { ProfileData } from "@/lib/actions/profile";

function getInitials(name: string | null | undefined, email: string | null | undefined): string {
  if (name?.trim()) {
    return name
      .trim()
      .split(/\s+/)
      .map((s) => s[0])
      .slice(0, 2)
      .join("")
      .toUpperCase();
  }
  if (email) {
    return email.slice(0, 2).toUpperCase();
  }
  return "?";
}

type SiteHeaderProps = {
  initialProfile?: ProfileData | null;
};

export function SiteHeader({ initialProfile }: SiteHeaderProps) {
  const router = useRouter();
  const { data: session, status } = useSession();
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [licenseOpen, setLicenseOpen] = useState(false);

  return (
    <>
    <header className="flex h-12 shrink-0 items-center justify-between gap-2 border-b border-border bg-card px-4 shadow-sm">
      <div className="flex items-center gap-2">
        <SidebarTrigger aria-label="Toggle sidebar" />
        <Separator orientation="vertical" className="h-6" />
        <span className="text-sm font-medium">Admin Center</span>
      </div>
      {status === "authenticated" && session?.user && (
        <DropdownMenu>
          <DropdownMenuTrigger className="flex items-center gap-2 rounded-full px-2 py-1 outline-hidden ring-ring focus-visible:ring-2 hover:bg-muted/50 transition-colors">
            <span className="hidden text-xs font-medium text-foreground sm:block">
              {session.user.name ?? session.user.email}
            </span>
            <Avatar size="sm" className="size-8">
              <AvatarImage
                src={(() => {
                  const url =
                    initialProfile?.avatar ??
                    initialProfile?.image ??
                    session.user.image ??
                    undefined;
                  if (!url) return undefined;
                  const sep = url.includes("?") ? "&" : "?";
                  const ts = initialProfile?.updatedAt
                    ? new Date(initialProfile.updatedAt).getTime()
                    : Date.now();
                  return `${url}${sep}t=${ts}`;
                })()}
                alt={session.user.name ?? session.user.email ?? "User"}
                referrerPolicy="no-referrer"
              />
              <AvatarFallback className="bg-[hsl(211,36%,25%)] text-white text-xs">
                {getInitials(session.user.name, session.user.email ?? undefined)}
              </AvatarFallback>
            </Avatar>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" sideOffset={8}>
            <DropdownMenuItem onClick={() => setEditProfileOpen(true)}>
              <UserCircle className="size-4" />
              Edit profile
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => router.push("/dashboard/my-tasks")}>
              <ClipboardList className="size-4" />
              My Tasks
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setLicenseOpen(true)}>
              <Shield className="size-4" />
              License
            </DropdownMenuItem>
            <DropdownMenuItem
              variant="destructive"
              onClick={() => signOut({ callbackUrl: "/" })}
            >
              <LogOut className="size-4" />
              Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </header>
    <EditProfileForm
      open={editProfileOpen}
      onOpenChange={setEditProfileOpen}
      initialProfile={initialProfile}
    />
    <LicenseDialog open={licenseOpen} onOpenChange={setLicenseOpen} />
    </>
  );
}
