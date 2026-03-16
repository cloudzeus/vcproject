import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { getBrands } from "@/lib/actions/brands";
import { BrandsClient } from "@/components/brands/brands-client";

export const dynamic = "force-dynamic";

export default async function BrandsPage() {
  const session = await auth();
  if (!session?.user) redirect("/");

  const brands = await getBrands();

  return (
    <div className="flex flex-1 flex-col gap-4">
      <div>
        <h1 className="text-lg font-semibold">Brands</h1>
        <p className="text-sm text-muted-foreground">
          Manage product brands
        </p>
      </div>
      <BrandsClient initialBrands={brands} />
    </div>
  );
}
