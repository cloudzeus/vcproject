"use client";

import { useState, useEffect } from "react";
import { Loader2, Upload, ImageIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { BrandListItem } from "@/lib/actions/brands";
import { createBrand, updateBrand } from "@/lib/actions/brands";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  brand: BrandListItem | null;
  onSuccess: () => void;
};

export function BrandFormDialog({
  open,
  onOpenChange,
  brand,
  onSuccess,
}: Props) {
  const [isPending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [currentLogo, setCurrentLogo] = useState<string | null>(null);

  const isEdit = !!brand;

  useEffect(() => {
    if (open && brand) {
      setName(brand.name);
      setCurrentLogo(brand.logo);
      setLogoFile(null);
      setLogoPreview(null);
    } else if (open && !brand) {
      setName("");
      setCurrentLogo(null);
      setLogoFile(null);
      setLogoPreview(null);
    }
    if (!open) setError(null);
  }, [open, brand]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setPending(true);

    let logoUrl: string | undefined;
    if (logoFile) {
      const uploadForm = new FormData();
      uploadForm.set("file", logoFile);
      uploadForm.set("folder", "brands");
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
    formData.set("name", name);

    const result = isEdit
      ? await updateBrand(brand!.id, formData, logoUrl)
      : await createBrand(formData, logoUrl);

    setPending(false);
    if (result.ok) onSuccess();
    else setError(result.error);
  }

  const displayLogo = logoPreview ?? currentLogo;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit brand" : "Add brand"}</DialogTitle>
          <DialogDescription>
            {isEdit ? "Update the brand." : "Create a new brand."}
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
                alt="Brand logo"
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
            <Label htmlFor="brand-name">Name</Label>
            <Input
              id="brand-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              placeholder="Brand name"
            />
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
