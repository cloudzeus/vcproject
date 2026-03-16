"use client";

import { useState, useEffect } from "react";
import { Loader2, Upload, ImageIcon, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { ProductListItem } from "@/lib/actions/products";
import type { CategoryListItem } from "@/lib/actions/product-categories";
import type { BrandListItem } from "@/lib/actions/brands";
import type { ProductImageItem } from "@/lib/actions/product-images";
import { createProduct, updateProduct } from "@/lib/actions/products";
import { getProductImages } from "@/lib/actions/product-images";
import { ProductImagesManager } from "./product-images-manager";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: ProductListItem | null;
  categories: CategoryListItem[];
  brands: BrandListItem[];
  isService: boolean;
  onSuccess: () => void;
};

export function ProductFormDialog({
  open,
  onOpenChange,
  product,
  categories,
  brands,
  isService,
  onSuccess,
}: Props) {
  const [isPending, setPending] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [currentImage, setCurrentImage] = useState<string | null>(null);
  const [productImages, setProductImages] = useState<ProductImageItem[]>([]);
  const [imagesLoading, setImagesLoading] = useState(false);

  const [form, setForm] = useState({
    name: "",
    description: "",
    code: "",
    slug: "",
    erpCode: "",
    manufactureCode: "",
    price: "",
    categoryId: "",
    brandId: "",
  });

  const isEdit = !!product;
  const typeLabel = isService ? "service" : "product";

  useEffect(() => {
    if (open && product) {
      setForm({
        name: product.name,
        description: product.description ?? "",
        code: product.code ?? "",
        slug: "",
        erpCode: product.erpCode ?? "",
        manufactureCode: product.manufactureCode ?? "",
        price: product.price ?? "",
        categoryId: product.categoryId ?? "",
        brandId: product.brandId ?? "",
      });
      setCurrentImage(product.image);
      setImageFile(null);
      setImagePreview(null);
      if (!isService) {
        setImagesLoading(true);
        getProductImages(product.id).then((imgs) => {
          setProductImages(imgs);
          setImagesLoading(false);
        });
      } else {
        setProductImages([]);
      }
    } else if (open && !product) {
      setProductImages([]);
      setForm({
        name: "",
        description: "",
        code: "",
        slug: "",
        erpCode: "",
        manufactureCode: "",
        price: "",
        categoryId: "",
        brandId: "",
      });
      setCurrentImage(null);
      setImageFile(null);
      setImagePreview(null);
    }
    if (!open) setError(null);
  }, [open, product]);

  async function generateDescription() {
    if (!form.name.trim()) {
      setError("Enter a name first to generate a description.");
      return;
    }
    setAiLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/generate-description", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: form.name, isService }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setError((body.error as string) || "Failed to generate description");
        setAiLoading(false);
        return;
      }
      const json = (await res.json()) as { description: string };
      setForm((s) => ({ ...s, description: json.description }));
    } catch {
      setError("Failed to generate description");
    }
    setAiLoading(false);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setPending(true);

    let imageUrl: string | undefined;
    if (imageFile) {
      const uploadForm = new FormData();
      uploadForm.set("file", imageFile);
      uploadForm.set("folder", isService ? "services" : "products");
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
    formData.set("name", form.name);
    formData.set("description", form.description);
    formData.set("code", form.code);
    formData.set("slug", "");
    formData.set("erpCode", form.erpCode);
    formData.set("manufactureCode", form.manufactureCode);
    formData.set("price", form.price);
    formData.set("isService", String(isService));
    formData.set("categoryId", form.categoryId);
    formData.set("brandId", form.brandId);

    const result = isEdit
      ? await updateProduct(product!.id, formData, imageUrl)
      : await createProduct(formData, imageUrl);

    setPending(false);
    if (result.ok) onSuccess();
    else setError(result.error);
  }

  const displayImage = imagePreview ?? currentImage;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? `Edit ${typeLabel}` : `Add ${typeLabel}`}
          </DialogTitle>
          <DialogDescription>
            {isEdit
              ? `Update ${typeLabel} details.`
              : `Create a new ${typeLabel}.`}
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
                alt={typeLabel}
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
                <span className="text-xs">{imageFile.name}</span>
              )}
            </Label>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="p-name">Name</Label>
            <Input
              id="p-name"
              value={form.name}
              onChange={(e) => setForm((s) => ({ ...s, name: e.target.value }))}
              required
              placeholder={`${isService ? "Service" : "Product"} name`}
            />
          </div>

          <div className="grid gap-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="p-description">Description</Label>
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={generateDescription}
                disabled={aiLoading || isPending}
              >
                {aiLoading ? (
                  <Loader2 className="size-3 animate-spin" />
                ) : (
                  <Sparkles className="size-3" />
                )}
                AI Generate
              </Button>
            </div>
            <Textarea
              id="p-description"
              value={form.description}
              onChange={(e) =>
                setForm((s) => ({ ...s, description: e.target.value }))
              }
              rows={4}
              placeholder="Description..."
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label htmlFor="p-code">Code</Label>
              <Input
                id="p-code"
                value={form.code}
                onChange={(e) =>
                  setForm((s) => ({ ...s, code: e.target.value }))
                }
                placeholder="Product code"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="p-code-display" className="text-muted-foreground">Slug</Label>
              <p id="p-code-display" className="px-2.5 py-1.5 text-sm text-muted-foreground">
                {form.name.trim() ? form.name.toLowerCase().replace(/[^\w\s-]/g, "").replace(/[\s_]+/g, "-").replace(/-+/g, "-").trim() : "auto-generated from name"}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label htmlFor="p-erp">ERP Code</Label>
              <Input
                id="p-erp"
                value={form.erpCode}
                onChange={(e) =>
                  setForm((s) => ({ ...s, erpCode: e.target.value }))
                }
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="p-mfr">Manufacture Code</Label>
              <Input
                id="p-mfr"
                value={form.manufactureCode}
                onChange={(e) =>
                  setForm((s) => ({ ...s, manufactureCode: e.target.value }))
                }
              />
            </div>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="p-price">Price</Label>
            <Input
              id="p-price"
              type="number"
              step="0.01"
              min="0"
              value={form.price}
              onChange={(e) =>
                setForm((s) => ({ ...s, price: e.target.value }))
              }
              placeholder="0.00"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label htmlFor="p-category">Category</Label>
              <Select
                id="p-category"
                value={form.categoryId}
                onValueChange={(v) => setForm((s) => ({ ...s, categoryId: v }))}
              >
                <option value="">No category</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="p-brand">Brand</Label>
              <Select
                id="p-brand"
                value={form.brandId}
                onValueChange={(v) => setForm((s) => ({ ...s, brandId: v }))}
              >
                <option value="">No brand</option>
                {brands.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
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

        {isEdit && !isService && product && (
          <div className="mt-4 border-t border-border pt-4">
            {imagesLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="size-6 animate-spin text-muted-foreground" />
              </div>
            ) : (
              <ProductImagesManager
                productId={product.id}
                images={productImages}
                onImagesChange={setProductImages}
              />
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
