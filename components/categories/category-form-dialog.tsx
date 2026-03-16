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
import type { CategoryListItem } from "@/lib/actions/product-categories";
import {
  createCategory,
  updateCategory,
} from "@/lib/actions/product-categories";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categories: CategoryListItem[];
  category: CategoryListItem | null;
  onSuccess: () => void;
};

export function CategoryFormDialog({
  open,
  onOpenChange,
  categories,
  category,
  onSuccess,
}: Props) {
  const [isPending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [parentId, setParentId] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [currentImage, setCurrentImage] = useState<string | null>(null);

  const isEdit = !!category;

  useEffect(() => {
    if (open && category) {
      setName(category.name);
      setParentId(category.parentId ?? "");
      setCurrentImage(category.image);
      setImageFile(null);
      setImagePreview(null);
    } else if (open && !category) {
      setName("");
      setParentId("");
      setCurrentImage(null);
      setImageFile(null);
      setImagePreview(null);
    }
    if (!open) setError(null);
  }, [open, category]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setPending(true);

    let imageUrl: string | undefined;
    if (imageFile) {
      const uploadForm = new FormData();
      uploadForm.set("file", imageFile);
      uploadForm.set("folder", "categories");
      const res = await fetch("/api/upload-image", {
        method: "POST",
        body: uploadForm,
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setError((body.error as string) || "Image upload failed");
        setPending(false);
        return;
      }
      const json = (await res.json()) as { url: string };
      imageUrl = json.url;
    }

    const formData = new FormData();
    formData.set("name", name);
    formData.set("parentId", parentId || "");

    const result = isEdit
      ? await updateCategory(category!.id, formData, imageUrl)
      : await createCategory(formData, imageUrl);

    setPending(false);
    if (result.ok) onSuccess();
    else setError(result.error);
  }

  const parentOptions = categories.filter(
    (c) => !isEdit || c.id !== category?.id
  );
  const displayImage = imagePreview ?? currentImage;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit category" : "Add category"}</DialogTitle>
          <DialogDescription>
            {isEdit ? "Update the category." : "Create a new product category."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="grid gap-4">
          {error && (
            <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          )}

          <div className="flex flex-col items-center gap-3 rounded-xl border border-border bg-muted/30 p-4">
            {displayImage ? (
              <img
                src={displayImage}
                alt="Category"
                className="size-24 rounded-lg border border-border object-cover"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="flex size-24 items-center justify-center rounded-lg border border-border bg-muted">
                <ImageIcon className="size-8 text-muted-foreground" />
              </div>
            )}
            <Label className="flex cursor-pointer flex-col items-center gap-1.5 text-center text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-2 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90">
                <Upload className="size-4" />
                {imageFile ? "Change image" : "Upload image"}
              </span>
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                disabled={isPending}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  setImageFile(file ?? null);
                  if (file) setImagePreview(URL.createObjectURL(file));
                  else setImagePreview(null);
                }}
              />
              {imageFile && (
                <span className="text-xs text-muted-foreground">
                  {imageFile.name}
                </span>
              )}
            </Label>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="cat-name">Name</Label>
            <Input
              id="cat-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              placeholder="Category name"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="cat-parent">Parent category</Label>
            <Select
              id="cat-parent"
              value={parentId}
              onValueChange={(v) => setParentId(v)}
            >
              <option value="">None (top level)</option>
              {parentOptions.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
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
