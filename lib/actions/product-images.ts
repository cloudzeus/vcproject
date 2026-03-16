"use server";

import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";

export type ProductImageItem = {
  id: string;
  url: string;
  order: number;
  isDefault: boolean;
};

export async function getProductImages(
  productId: string
): Promise<ProductImageItem[]> {
  await auth();
  return prisma.productImage.findMany({
    where: { productId },
    orderBy: { order: "asc" },
    select: { id: true, url: true, order: true, isDefault: true },
  });
}

export type ImageResult = { ok: true } | { ok: false; error: string };

export async function addProductImages(
  productId: string,
  urls: string[]
): Promise<ImageResult> {
  await auth();
  if (urls.length === 0) return { ok: false, error: "No images" };

  try {
    const maxOrder = await prisma.productImage.aggregate({
      where: { productId },
      _max: { order: true },
    });
    let nextOrder = (maxOrder._max.order ?? -1) + 1;

    const hasExisting = await prisma.productImage.count({
      where: { productId },
    });

    await prisma.productImage.createMany({
      data: urls.map((url, i) => ({
        productId,
        url,
        order: nextOrder + i,
        isDefault: hasExisting === 0 && i === 0,
      })),
    });

    revalidatePath("/dashboard/products");
    revalidatePath("/dashboard/services");
    return { ok: true };
  } catch (e) {
    console.error(e);
    return { ok: false, error: "Failed to add images" };
  }
}

export async function deleteProductImage(id: string): Promise<ImageResult> {
  await auth();
  try {
    const img = await prisma.productImage.findUnique({ where: { id } });
    if (!img) return { ok: false, error: "Image not found" };

    await prisma.productImage.delete({ where: { id } });

    if (img.isDefault) {
      const next = await prisma.productImage.findFirst({
        where: { productId: img.productId },
        orderBy: { order: "asc" },
      });
      if (next) {
        await prisma.productImage.update({
          where: { id: next.id },
          data: { isDefault: true },
        });
      }
    }

    revalidatePath("/dashboard/products");
    revalidatePath("/dashboard/services");
    return { ok: true };
  } catch (e) {
    console.error(e);
    return { ok: false, error: "Failed to delete image" };
  }
}

export async function reorderProductImages(
  orderedIds: string[]
): Promise<ImageResult> {
  await auth();
  try {
    await prisma.$transaction(
      orderedIds.map((id, index) =>
        prisma.productImage.update({
          where: { id },
          data: { order: index },
        })
      )
    );
    revalidatePath("/dashboard/products");
    revalidatePath("/dashboard/services");
    return { ok: true };
  } catch (e) {
    console.error(e);
    return { ok: false, error: "Failed to reorder images" };
  }
}

export async function setDefaultImage(id: string): Promise<ImageResult> {
  await auth();
  try {
    const img = await prisma.productImage.findUnique({ where: { id } });
    if (!img) return { ok: false, error: "Image not found" };

    await prisma.$transaction([
      prisma.productImage.updateMany({
        where: { productId: img.productId },
        data: { isDefault: false },
      }),
      prisma.productImage.update({
        where: { id },
        data: { isDefault: true },
      }),
    ]);

    revalidatePath("/dashboard/products");
    revalidatePath("/dashboard/services");
    return { ok: true };
  } catch (e) {
    console.error(e);
    return { ok: false, error: "Failed to set default image" };
  }
}
