"use client";

import { useState, useEffect } from "react";
import { Loader2, UserCircle, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { UserListItem } from "@/lib/actions/users";
import type { DepartmentListItem } from "@/lib/actions/departments";
import { getUserById, createUser, updateUser } from "@/lib/actions/users";
import { COUNTRIES, DEFAULT_COUNTRY } from "@/lib/countries";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  departments: DepartmentListItem[];
  user: UserListItem | null;
  onSuccess: () => void;
};

export function UserFormDialog({
  open,
  onOpenChange,
  departments,
  user,
  onSuccess,
}: Props) {
  const [isPending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "user" as "user" | "admin",
    departmentId: "",
    phone: "",
    workPhone: "",
    mobileNumber: "",
    address: "",
    zip: "",
    city: "",
    country: "",
  });
  const [loading, setLoading] = useState(false);
  const [currentAvatarUrl, setCurrentAvatarUrl] = useState<string | null>(null);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);

  const isEdit = !!user;

  useEffect(() => {
    if (open && user) {
      setLoading(true);
      setAvatarFile(null);
      setAvatarPreview(null);
      getUserById(user.id).then((u) => {
        setLoading(false);
        if (u) {
          setCurrentAvatarUrl(u.avatar ?? u.image ?? null);
          setForm({
            name: u.name ?? "",
            email: u.email ?? "",
            password: "",
            role: (u.role as "user" | "admin") ?? "user",
            departmentId: u.departmentId ?? "",
            phone: u.phone ?? "",
            workPhone: u.workPhone ?? "",
            mobileNumber: u.mobileNumber ?? "",
            address: u.address ?? "",
            zip: u.zip ?? "",
            city: u.city ?? "",
            country: u.country ?? DEFAULT_COUNTRY,
          });
        }
      });
    } else if (open && !user) {
      setCurrentAvatarUrl(null);
      setAvatarFile(null);
      setAvatarPreview(null);
      setForm({
        name: "",
        email: "",
        password: "",
        role: "user",
        departmentId: "",
        phone: "",
        workPhone: "",
        mobileNumber: "",
        address: "",
        zip: "",
        city: "",
        country: DEFAULT_COUNTRY,
      });
    }
    if (!open) setError(null);
  }, [open, user]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formEl = e.currentTarget;
    setError(null);
    setPending(true);

    let avatarUrl: string | undefined;
    if (isEdit && avatarFile) {
      const uploadForm = new FormData();
      uploadForm.set("avatar", avatarFile);
      uploadForm.set("userId", user!.id);
      const res = await fetch("/api/upload-avatar", {
        method: "POST",
        body: uploadForm,
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setError((body.error as string) || "Avatar upload failed");
        setPending(false);
        return;
      }
      const json = (await res.json()) as { url: string };
      avatarUrl = json.url;
    }

    const formData = new FormData(formEl);
    formData.set("name", form.name);
    formData.set("email", form.email);
    formData.set("password", form.password);
    formData.set("role", form.role);
    formData.set("departmentId", form.departmentId || "");
    formData.set("phone", form.phone);
    formData.set("workPhone", form.workPhone);
    formData.set("mobileNumber", form.mobileNumber);
    formData.set("address", form.address);
    formData.set("zip", form.zip);
    formData.set("city", form.city);
    formData.set("country", form.country);

    const result = isEdit
      ? await updateUser(user!.id, formData, avatarUrl)
      : await createUser(formData);
    setPending(false);
    if (result.ok) onSuccess();
    else setError(result.error);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit user" : "Add user"}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Update user details and department."
              : "Create a new user. Password is required."}
          </DialogDescription>
        </DialogHeader>
        {loading ? (
          <div className="flex min-h-[200px] items-center justify-center">
            <Loader2 className="size-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="grid gap-4">
            {error && (
              <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {error}
              </p>
            )}
            {isEdit && (
              <div className="flex flex-col items-center gap-3 rounded-xl border border-border bg-muted/30 p-4">
                <Avatar size="lg" className="size-20 rounded-xl">
                  <AvatarImage
                    src={avatarPreview ?? currentAvatarUrl ?? undefined}
                    alt="Avatar"
                    className="rounded-xl object-cover"
                  />
                  <AvatarFallback className="rounded-xl bg-muted">
                    <UserCircle className="size-10 text-muted-foreground" />
                  </AvatarFallback>
                </Avatar>
                <Label className="flex cursor-pointer flex-col items-center gap-1.5 text-center text-sm text-muted-foreground">
                  <span className="inline-flex items-center gap-2 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90">
                    <Upload className="size-4" />
                    {avatarFile ? "Change photo" : "Upload photo"}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    disabled={isPending}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      setAvatarFile(file ?? null);
                      if (file) setAvatarPreview(URL.createObjectURL(file));
                      else setAvatarPreview(null);
                    }}
                  />
                  {avatarFile && (
                    <span className="text-xs text-muted-foreground">{avatarFile.name}</span>
                  )}
                </Label>
              </div>
            )}
            <div className="grid gap-2">
              <Label htmlFor="user-name">Name</Label>
              <Input
                id="user-name"
                name="name"
                value={form.name}
                onChange={(e) => setForm((s) => ({ ...s, name: e.target.value }))}
                required
                placeholder="Full name"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="user-email">Email</Label>
              <Input
                id="user-email"
                name="email"
                type="email"
                value={form.email}
                onChange={(e) => setForm((s) => ({ ...s, email: e.target.value }))}
                required
                placeholder="email@example.com"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="user-password">
                Password {isEdit && "(leave blank to keep current)"}
              </Label>
              <Input
                id="user-password"
                name="password"
                type="password"
                value={form.password}
                onChange={(e) => setForm((s) => ({ ...s, password: e.target.value }))}
                required={!isEdit}
                minLength={6}
                placeholder={isEdit ? "••••••••" : "Min 6 characters"}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="user-role">Role</Label>
              <Select
                id="user-role"
                name="role"
                value={form.role}
                onValueChange={(v) => setForm((s) => ({ ...s, role: v as "user" | "admin" }))}
              >
                <option value="user">user</option>
                <option value="admin">admin</option>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="user-department">Department</Label>
              <Select
                id="user-department"
                name="departmentId"
                value={form.departmentId}
                onValueChange={(v) => setForm((s) => ({ ...s, departmentId: v }))}
              >
                <option value="">No department</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-2">
                <Label htmlFor="user-phone">Phone</Label>
                <Input
                  id="user-phone"
                  name="phone"
                  value={form.phone}
                  onChange={(e) => setForm((s) => ({ ...s, phone: e.target.value }))}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="user-workPhone">Work phone</Label>
                <Input
                  id="user-workPhone"
                  name="workPhone"
                  value={form.workPhone}
                  onChange={(e) => setForm((s) => ({ ...s, workPhone: e.target.value }))}
                />
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="user-mobileNumber">Mobile</Label>
              <Input
                id="user-mobileNumber"
                name="mobileNumber"
                value={form.mobileNumber}
                onChange={(e) => setForm((s) => ({ ...s, mobileNumber: e.target.value }))}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="user-address">Address</Label>
              <Input
                id="user-address"
                name="address"
                value={form.address}
                onChange={(e) => setForm((s) => ({ ...s, address: e.target.value }))}
              />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="grid gap-2">
                <Label htmlFor="user-zip">ZIP</Label>
                <Input
                  id="user-zip"
                  name="zip"
                  value={form.zip}
                  onChange={(e) => setForm((s) => ({ ...s, zip: e.target.value }))}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="user-city">City</Label>
                <Input
                  id="user-city"
                  name="city"
                  value={form.city}
                  onChange={(e) => setForm((s) => ({ ...s, city: e.target.value }))}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="user-country">Country</Label>
                <Select
                  id="user-country"
                  name="country"
                  value={form.country}
                  onValueChange={(v) => setForm((s) => ({ ...s, country: v }))}
                >
                  {(!form.country || !COUNTRIES.includes(form.country as (typeof COUNTRIES)[number])) &&
                    form.country && (
                      <option value={form.country}>{form.country}</option>
                    )}
                  {COUNTRIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending && <Loader2 className="size-4 animate-spin" />}
                {isEdit ? "Save" : "Create"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
