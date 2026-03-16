"use client";

import { useState, useEffect } from "react";
import { Loader2, Upload, ImageIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { ContactListItem } from "@/lib/actions/contacts";
import { createContact, updateContact } from "@/lib/actions/contacts";
import { COUNTRIES, DEFAULT_COUNTRY } from "@/lib/countries";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  contact: ContactListItem | null;
  defaultType: "customer" | "supplier";
  onSuccess: () => void;
};

export function ContactFormDialog({
  open,
  onOpenChange,
  contact,
  defaultType,
  onSuccess,
}: Props) {
  const [isPending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [currentLogo, setCurrentLogo] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: "",
    afm: "",
    phone01: "",
    phone02: "",
    email: "",
    address: "",
    city: "",
    country: DEFAULT_COUNTRY as string,
    isCustomer: defaultType === "customer",
    isSupplier: defaultType === "supplier",
  });

  const isEdit = !!contact;

  useEffect(() => {
    if (open && contact) {
      setForm({
        name: contact.name,
        afm: contact.afm ?? "",
        phone01: contact.phone01 ?? "",
        phone02: contact.phone02 ?? "",
        email: contact.email ?? "",
        address: contact.address ?? "",
        city: contact.city ?? "",
        country: contact.country ?? DEFAULT_COUNTRY,
        isCustomer: contact.isCustomer,
        isSupplier: contact.isSupplier,
      });
      setCurrentLogo(contact.logo);
      setLogoFile(null);
      setLogoPreview(null);
    } else if (open && !contact) {
      setForm({
        name: "",
        afm: "",
        phone01: "",
        phone02: "",
        email: "",
        address: "",
        city: "",
        country: DEFAULT_COUNTRY,
        isCustomer: defaultType === "customer",
        isSupplier: defaultType === "supplier",
      });
      setCurrentLogo(null);
      setLogoFile(null);
      setLogoPreview(null);
    }
    if (!open) setError(null);
  }, [open, contact, defaultType]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setPending(true);

    let logoUrl: string | undefined;
    if (logoFile) {
      const uploadForm = new FormData();
      uploadForm.set("file", logoFile);
      uploadForm.set("folder", "contacts");
      const res = await fetch("/api/upload-image", {
        method: "POST",
        body: uploadForm,
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setError((body.error as string) || "Logo upload failed");
        setPending(false);
        return;
      }
      const json = (await res.json()) as { url: string };
      logoUrl = json.url;
    }

    const formData = new FormData();
    formData.set("name", form.name);
    formData.set("afm", form.afm);
    formData.set("phone01", form.phone01);
    formData.set("phone02", form.phone02);
    formData.set("email", form.email);
    formData.set("address", form.address);
    formData.set("city", form.city);
    formData.set("country", form.country);
    formData.set("isCustomer", String(form.isCustomer));
    formData.set("isSupplier", String(form.isSupplier));

    const result = isEdit
      ? await updateContact(contact!.id, formData, logoUrl)
      : await createContact(formData, logoUrl);

    setPending(false);
    if (result.ok) onSuccess();
    else setError(result.error);
  }

  const displayLogo = logoPreview ?? currentLogo;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? "Edit contact" : `Add ${defaultType}`}
          </DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Update contact details."
              : `Create a new ${defaultType}.`}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="grid gap-4">
          {error && (
            <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          )}

          <div className="flex flex-col items-center gap-3 rounded-xl border border-border bg-muted/30 p-4">
            {displayLogo ? (
              <img
                src={displayLogo}
                alt="Logo"
                className="size-20 rounded-lg border border-border object-contain"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="flex size-20 items-center justify-center rounded-lg border border-border bg-muted">
                <ImageIcon className="size-8 text-muted-foreground" />
              </div>
            )}
            <Label className="flex cursor-pointer flex-col items-center gap-1.5 text-center text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-2 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90">
                <Upload className="size-4" />
                {logoFile ? "Change logo" : "Upload logo"}
              </span>
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                disabled={isPending}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  setLogoFile(file ?? null);
                  if (file) setLogoPreview(URL.createObjectURL(file));
                  else setLogoPreview(null);
                }}
              />
              {logoFile && (
                <span className="text-xs">{logoFile.name}</span>
              )}
            </Label>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="c-name">Name</Label>
            <Input
              id="c-name"
              value={form.name}
              onChange={(e) => setForm((s) => ({ ...s, name: e.target.value }))}
              required
              placeholder="Company or person name"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label htmlFor="c-afm">AFM (Tax ID)</Label>
              <Input
                id="c-afm"
                value={form.afm}
                onChange={(e) => setForm((s) => ({ ...s, afm: e.target.value }))}
                placeholder="Tax ID"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="c-email">Email</Label>
              <Input
                id="c-email"
                type="email"
                value={form.email}
                onChange={(e) => setForm((s) => ({ ...s, email: e.target.value }))}
                placeholder="email@example.com"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label htmlFor="c-phone01">Phone 1</Label>
              <Input
                id="c-phone01"
                value={form.phone01}
                onChange={(e) => setForm((s) => ({ ...s, phone01: e.target.value }))}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="c-phone02">Phone 2</Label>
              <Input
                id="c-phone02"
                value={form.phone02}
                onChange={(e) => setForm((s) => ({ ...s, phone02: e.target.value }))}
              />
            </div>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="c-address">Address</Label>
            <Input
              id="c-address"
              value={form.address}
              onChange={(e) => setForm((s) => ({ ...s, address: e.target.value }))}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label htmlFor="c-city">City</Label>
              <Input
                id="c-city"
                value={form.city}
                onChange={(e) => setForm((s) => ({ ...s, city: e.target.value }))}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="c-country">Country</Label>
              <Select
                id="c-country"
                value={form.country}
                onValueChange={(v) => setForm((s) => ({ ...s, country: v }))}
              >
                {COUNTRIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.isCustomer}
                onChange={(e) =>
                  setForm((s) => ({ ...s, isCustomer: e.target.checked }))
                }
                className="size-4 rounded border-input"
              />
              Customer
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.isSupplier}
                onChange={(e) =>
                  setForm((s) => ({ ...s, isSupplier: e.target.checked }))
                }
                className="size-4 rounded border-input"
              />
              Supplier
            </label>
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
      </DialogContent>
    </Dialog>
  );
}
