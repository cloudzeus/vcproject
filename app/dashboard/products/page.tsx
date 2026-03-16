import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { getProducts } from "@/lib/actions/products";
import { getProductCategories } from "@/lib/actions/product-categories";
import { getBrands } from "@/lib/actions/brands";
import { ProductsClient } from "@/components/products/products-client";

export const dynamic = "force-dynamic";

export default async function ProductsPage() {
  const session = await auth();
  if (!session?.user) redirect("/");

  const [products, categories, brands] = await Promise.all([
    getProducts(false),
    getProductCategories(),
    getBrands(),
  ]);

  return (
    <div className="flex flex-1 flex-col gap-4">
      <div>
        <h1 className="text-lg font-semibold">Products</h1>
        <p className="text-sm text-muted-foreground">
          Manage your product catalog
        </p>
      </div>
      <ProductsClient
        initialProducts={products}
        categories={categories}
        brands={brands}
        isService={false}
      />
    </div>
  );
}
