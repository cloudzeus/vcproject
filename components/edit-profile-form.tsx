"use client";

import { useState, useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Loader2, UserCircle, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { updateProfile, type ProfileData } from "@/lib/actions/profile";

type FormState = {
  name: string;
  phone: string;
  workPhone: string;
  mobileNumber: string;
  address: string;
  zip: string;
  city: string;
  country: string;
};

const emptyForm: FormState = {
  name: "",
  phone: "",
  workPhone: "",
  mobileNumber: "",
  address: "",
  zip: "",
  city: "",
  country: "",
};

function profileToForm(p: ProfileData | null): FormState {
  if (!p) return emptyForm;
  return {
    name: p.name ?? "",
    phone: p.phone ?? "",
    workPhone: p.workPhone ?? "",
    mobileNumber: p.mobileNumber ?? "",
    address: p.address ?? "",
    zip: p.zip ?? "",
    city: p.city ?? "",
    country: p.country ?? "",
  };
}

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Profile data from server (e.g. from layout). Avoids client-side getProfile(). */
  initialProfile?: ProfileData | null;
};

export function EditProfileForm({ open, onOpenChange, initialProfile }: Props) {
  const router = useRouter();
  const { update: refetchSession } = useSession();
  const [isPending, startTransition] = useTransition();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [error, setError] = useState<string | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarCacheKey, setAvatarCacheKey] = useState(0);

  useEffect(() => {
    if (open) {
      setError(null);
      setAvatarPreview(null);
      setAvatarFile(null);
      setAvatarCacheKey((k) => k + 1);
      const p = initialProfile ?? null;
      setProfile(p);
      setForm(profileToForm(p));
    }
  }, [open, initialProfile]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const formEl = e.currentTarget;

    startTransition(async () => {
      let avatarUrl: string | undefined;
      if (avatarFile) {
        const uploadForm = new FormData();
        uploadForm.set("avatar", avatarFile);
        const res = await fetch("/api/upload-avatar", {
          method: "POST",
          body: uploadForm,
        });
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          setError((body.error as string) || "Avatar upload failed");
          return;
        }
        const json = (await res.json()) as { url: string };
        avatarUrl = json.url;
      }

      const formData = new FormData(formEl);
      formData.delete("avatar");
      const result = await updateProfile(formData, avatarUrl);
      if (result.ok) {
        await refetchSession();
        onOpenChange(false);
        router.refresh();
      } else {
        setError(result.error);
      }
    });
  }

  function onAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    setAvatarFile(file ?? null);
    if (file) setAvatarPreview(URL.createObjectURL(file));
    else setAvatarPreview(null);
  }

  const avatarUrl = profile?.avatar ?? profile?.image;
  const displayImage = avatarPreview
    ?? (avatarUrl ? `${avatarUrl}${avatarUrl.includes("?") ? "&" : "?"}v=${avatarCacheKey}` : undefined);

  return (
    <Dialog open={open} onOpenChange={onOpenChange} modal>
      <DialogContent
        className="sm:max-w-lg"
        overlayClassName="bg-black/40 backdrop-blur-sm"
      >
        <DialogHeader>
          <DialogTitle className="text-foreground">Edit profile</DialogTitle>
          <DialogDescription>
            Update your details and photo. Images are converted to WebP.
          </DialogDescription>
        </DialogHeader>
        {profile === null ? (
          <div className="flex min-h-[320px] items-center justify-center py-8">
            <Loader2 className="size-8 animate-spin text-primary" />
          </div>
        ) : (
          <form
            className="grid gap-6"
            encType="multipart/form-data"
            onSubmit={handleSubmit}
          >
            {error && (
              <div className="rounded-lg border border-destructive/50 bg-destructive/10 px-3 py-2 text-sm text-destructive" role="alert">
                {error}
              </div>
            )}

            {/* Avatar – design system: rounded frame, clear CTA */}
            <div className="flex flex-col items-center gap-3 rounded-xl border border-border bg-muted/30 p-4">
              <Avatar size="lg" className="size-24 rounded-xl ring-2 ring-border">
                <AvatarImage
                  src={displayImage}
                  alt="Avatar"
                  className="rounded-xl object-cover"
                  referrerPolicy="no-referrer"
                />
                <AvatarFallback className="rounded-xl bg-muted">
                  <UserCircle className="size-12 text-muted-foreground" />
                </AvatarFallback>
              </Avatar>
              <Label className="flex cursor-pointer flex-col items-center gap-1.5 text-center text-sm text-muted-foreground">
                <span className="inline-flex items-center gap-2 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90">
                  <Upload className="size-4" />
                  {avatarFile ? "Change photo" : "Upload photo"}
                </span>
                <input
                  type="file"
                  name="avatar"
                  accept="image/*"
                  className="sr-only"
                  onChange={onAvatarChange}
                  disabled={isPending}
                />
                {avatarFile && (
                  <span className="text-xs text-muted-foreground">{avatarFile.name}</span>
                )}
              </Label>
            </div>

            <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
              <span className="mb-3 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Profile</span>
              <div className="grid gap-4">
              <div className="grid gap-2">
                <Label htmlFor="edit-name" className="text-sm font-medium text-foreground">Name</Label>
                <Input
                  id="edit-name"
                  name="name"
                  value={form.name}
                  onChange={(e) => setForm((s) => ({ ...s, name: e.target.value }))}
                  placeholder="Your name"
                  disabled={isPending}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="edit-email" className="text-sm font-medium text-foreground">Email</Label>
                <Input
                  id="edit-email"
                  name="email"
                  type="email"
                  value={profile.email ?? ""}
                  readOnly
                  disabled
                  className="cursor-not-allowed bg-muted"
                />
                <p className="text-xs text-muted-foreground">Email cannot be changed here.</p>
              </div>
              </div>
            </div>

            <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
              <span className="mb-3 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Contact</span>
              <div className="grid grid-cols-2 gap-3">
                <div className="grid gap-2">
                  <Label htmlFor="edit-phone" className="text-sm">Phone</Label>
                  <Input
                    id="edit-phone"
                    name="phone"
                    value={form.phone}
                    onChange={(e) => setForm((s) => ({ ...s, phone: e.target.value }))}
                    placeholder="Phone"
                    disabled={isPending}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="edit-workPhone" className="text-sm">Work phone</Label>
                  <Input
                    id="edit-workPhone"
                    name="workPhone"
                    value={form.workPhone}
                    onChange={(e) => setForm((s) => ({ ...s, workPhone: e.target.value }))}
                    placeholder="Work phone"
                    disabled={isPending}
                  />
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="edit-mobileNumber" className="text-sm">Mobile number</Label>
                <Input
                  id="edit-mobileNumber"
                  name="mobileNumber"
                  value={form.mobileNumber}
                  onChange={(e) => setForm((s) => ({ ...s, mobileNumber: e.target.value }))}
                  placeholder="Mobile number"
                  disabled={isPending}
                />
              </div>
            </div>

            <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
              <span className="mb-3 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Address</span>
              <div className="grid gap-3">
                <div className="grid gap-2">
                  <Label htmlFor="edit-address" className="text-sm">Street address</Label>
                  <Textarea
                    id="edit-address"
                    name="address"
                    value={form.address}
                    onChange={(e) => setForm((s) => ({ ...s, address: e.target.value }))}
                    placeholder="Street address"
                    rows={2}
                    disabled={isPending}
                  />
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div className="grid gap-2">
                    <Label htmlFor="edit-zip" className="text-sm">ZIP</Label>
                    <Input
                      id="edit-zip"
                      name="zip"
                      value={form.zip}
                      onChange={(e) => setForm((s) => ({ ...s, zip: e.target.value }))}
                      placeholder="ZIP"
                      disabled={isPending}
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="edit-city" className="text-sm">City</Label>
                    <Input
                      id="edit-city"
                      name="city"
                      value={form.city}
                      onChange={(e) => setForm((s) => ({ ...s, city: e.target.value }))}
                      placeholder="City"
                      disabled={isPending}
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="edit-country" className="text-sm">Country</Label>
                    <Input
                      id="edit-country"
                      name="country"
                      value={form.country}
                      onChange={(e) => setForm((s) => ({ ...s, country: e.target.value }))}
                      placeholder="Country"
                      disabled={isPending}
                    />
                  </div>
                </div>
              </div>
            </div>

            <DialogFooter showCloseButton>
              <Button type="submit" disabled={isPending} className="bg-primary text-primary-foreground">
                {isPending && <Loader2 className="size-4 animate-spin" />}
                Save changes
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
