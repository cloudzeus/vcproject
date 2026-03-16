import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { getProductCategories } from "@/lib/actions/product-categories";
import { CategoriesClient } from "@/components/categories/categories-client";

export const dynamic = "force-dynamic";

export default async function CategoriesPage() {
  const session = await auth();
  if (!session?.user) redirect("/");

  const categories = await getProductCategories();

  return (
    <div className="flex flex-1 flex-col gap-4">
      <div>
        <h1 className="text-lg font-semibold">Product Categories</h1>
        <p className="text-sm text-muted-foreground">
          Manage categories. Drag rows to reorder.
        </p>
      </div>
      <CategoriesClient initialCategories={categories} />
    </div>
  );
}
