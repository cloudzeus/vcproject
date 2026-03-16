"use client";

import { useState, useCallback } from "react";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  rectSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  GripVertical,
  Loader2,
  Plus,
  Star,
  Trash2,
  Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import type { ProductImageItem } from "@/lib/actions/product-images";
import {
  addProductImages,
  deleteProductImage,
  reorderProductImages,
  setDefaultImage,
} from "@/lib/actions/product-images";

type Props = {
  productId: string;
  images: ProductImageItem[];
  onImagesChange: (images: ProductImageItem[]) => void;
};

function SortableImage({
  image,
  onDelete,
  onSetDefault,
}: {
  image: ProductImageItem;
  onDelete: () => void;
  onSetDefault: () => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: image.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="group relative rounded-lg border border-border bg-card overflow-hidden"
    >
      <img
        src={image.url}
        alt=""
        className="aspect-square w-full object-cover"
        referrerPolicy="no-referrer"
      />
      {image.isDefault && (
        <span className="absolute top-1.5 left-1.5 rounded bg-primary px-1.5 py-0.5 text-[10px] font-semibold text-primary-foreground">
          Default
        </span>
      )}
      <div className="absolute inset-0 flex items-end justify-between bg-gradient-to-t from-black/60 via-transparent to-transparent p-1.5 opacity-0 transition-opacity group-hover:opacity-100">
        <div className="flex gap-1">
          <button
            type="button"
            className="flex size-7 cursor-grab items-center justify-center rounded bg-black/50 text-white hover:bg-black/70 active:cursor-grabbing"
            {...attributes}
            {...listeners}
          >
            <GripVertical className="size-3.5" />
          </button>
          {!image.isDefault && (
            <button
              type="button"
              className="flex size-7 items-center justify-center rounded bg-black/50 text-white hover:bg-amber-500"
              onClick={onSetDefault}
              title="Set as default"
            >
              <Star className="size-3.5" />
            </button>
          )}
        </div>
        <button
          type="button"
          className="flex size-7 items-center justify-center rounded bg-black/50 text-white hover:bg-destructive"
          onClick={onDelete}
          title="Delete"
        >
          <Trash2 className="size-3.5" />
        </button>
      </div>
    </div>
  );
}

export function ProductImagesManager({
  productId,
  images,
  onImagesChange,
}: Props) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = useCallback(
    async (event: DragEndEvent) => {
      const { active, over } = event;
      if (!over || active.id === over.id) return;

      const oldIndex = images.findIndex((img) => img.id === active.id);
      const newIndex = images.findIndex((img) => img.id === over.id);
      const reordered = arrayMove(images, oldIndex, newIndex);
      onImagesChange(reordered);

      await reorderProductImages(reordered.map((img) => img.id));
    },
    [images, onImagesChange]
  );

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploading(true);
    setError(null);

    const uploadForm = new FormData();
    uploadForm.set("folder", `products/${productId}`);
    for (let i = 0; i < files.length; i++) {
      uploadForm.append("files", files[i]);
    }

    try {
      const res = await fetch("/api/upload-images", {
        method: "POST",
        body: uploadForm,
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setError((body.error as string) || "Upload failed");
        setUploading(false);
        return;
      }

      const json = (await res.json()) as {
        urls: string[];
        errors?: string[];
      };

      if (json.errors?.length) {
        setError(`Some uploads failed: ${json.errors.join(", ")}`);
      }

      if (json.urls.length > 0) {
        const result = await addProductImages(productId, json.urls);
        if (!result.ok) {
          setError(result.error);
        } else {
          const { getProductImages } = await import(
            "@/lib/actions/product-images"
          );
          const updated = await getProductImages(productId);
          onImagesChange(updated);
        }
      }
    } catch {
      setError("Upload failed");
    }

    setUploading(false);
    e.target.value = "";
  }

  async function handleDelete(id: string) {
    const result = await deleteProductImage(id);
    if (result.ok) {
      const { getProductImages } = await import(
        "@/lib/actions/product-images"
      );
      const updated = await getProductImages(productId);
      onImagesChange(updated);
    } else {
      setError(result.error);
    }
  }

  async function handleSetDefault(id: string) {
    const result = await setDefaultImage(id);
    if (result.ok) {
      onImagesChange(
        images.map((img) => ({
          ...img,
          isDefault: img.id === id,
        }))
      );
    } else {
      setError(result.error);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Product Images ({images.length})
        </p>
        <Label className="cursor-pointer">
          <span className="inline-flex items-center gap-2 rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90">
            {uploading ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Plus className="size-3.5" />
            )}
            {uploading ? "Uploading..." : "Add images"}
          </span>
          <input
            type="file"
            accept="image/*"
            multiple
            className="sr-only"
            disabled={uploading}
            onChange={handleUpload}
          />
        </Label>
      </div>

      {error && (
        <p className="rounded-md bg-destructive/10 px-3 py-2 text-xs text-destructive">
          {error}
        </p>
      )}

      {images.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border-2 border-dashed border-border py-8 text-center">
          <Upload className="size-8 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">
            No images yet. Upload images for this product.
          </p>
        </div>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={images.map((img) => img.id)}
            strategy={rectSortingStrategy}
          >
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5">
              {images.map((img) => (
                <SortableImage
                  key={img.id}
                  image={img}
                  onDelete={() => handleDelete(img.id)}
                  onSetDefault={() => handleSetDefault(img.id)}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}
    </div>
  );
}
