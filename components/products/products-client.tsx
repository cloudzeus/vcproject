"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2, ImageIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  type DataTableColumn,
  DataTable,
} from "@/components/ui/data-table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { ProductListItem } from "@/lib/actions/products";
import type { CategoryListItem } from "@/lib/actions/product-categories";
import type { BrandListItem } from "@/lib/actions/brands";
import { deleteProduct } from "@/lib/actions/products";
import { ProductFormDialog } from "./product-form-dialog";

type Props = {
  initialProducts: ProductListItem[];
  categories: CategoryListItem[];
  brands: BrandListItem[];
  isService: boolean;
};

export function ProductsClient({
  initialProducts,
  categories,
  brands,
  isService,
}: Props) {
  const router = useRouter();
  const [products, setProducts] = useState(initialProducts);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductListItem | null>(null);

  useEffect(() => {
    setProducts(initialProducts);
  }, [initialProducts]);

  async function handleDelete(id: string) {
    if (!confirm(`Delete this ${isService ? "service" : "product"}?`)) return;
    const res = await deleteProduct(id);
    if (res.ok) router.refresh();
    else alert(res.error);
  }

  function handleSuccess() {
    setDialogOpen(false);
    setEditingProduct(null);
    router.refresh();
  }

  const typeLabel = isService ? "service" : "product";

  const columns: DataTableColumn<ProductListItem>[] = [
    {
      id: "image",
      header: "Image",
      size: 64,
      enableSorting: false,
      enableHiding: true,
      cell: ({ row }) =>
        row.original.image ? (
          <img
            src={row.original.image}
            alt={row.original.name}
            className="size-10 rounded-md border border-border object-cover"
            referrerPolicy="no-referrer"
          />
        ) : (
          <div className="flex size-10 items-center justify-center rounded-md border border-border bg-muted">
            <ImageIcon className="size-4 text-muted-foreground" />
          </div>
        ),
    },
    {
      id: "name",
      header: "Name",
      accessorKey: "name",
      enableSorting: true,
      enableHiding: true,
      cell: ({ getValue }) => (
        <span className="font-medium">{getValue() as string}</span>
      ),
    },
    {
      id: "code",
      header: "Code",
      accessorKey: "code",
      enableSorting: true,
      enableHiding: true,
      cell: ({ getValue }) => (
        <span className="text-muted-foreground">
          {(getValue() as string) || "—"}
        </span>
      ),
    },
    {
      id: "category",
      header: "Category",
      accessorFn: (row) => row.categoryName ?? "",
      enableSorting: true,
      enableHiding: true,
      cell: ({ row }) => (
        <span className="text-sm">
          {row.original.categoryName || "—"}
        </span>
      ),
    },
    {
      id: "brand",
      header: "Brand",
      accessorFn: (row) => row.brandName ?? "",
      enableSorting: true,
      enableHiding: true,
      cell: ({ row }) => (
        <span className="text-sm">
          {row.original.brandName || "—"}
        </span>
      ),
    },
    {
      id: "price",
      header: "Price",
      accessorFn: (row) => row.price ?? "",
      enableSorting: true,
      enableHiding: true,
      cell: ({ row }) => (
        <span className="tabular-nums">
          {row.original.price ? `€${row.original.price}` : "—"}
        </span>
      ),
    },
    {
      id: "actions",
      header: () => <span className="sr-only">Actions</span>,
      size: 80,
      enableSorting: false,
      enableHiding: false,
      cell: ({ row }) => (
        <div onClick={(e) => e.stopPropagation()}>
          <DropdownMenu>
            <DropdownMenuTrigger className="inline-flex h-7 min-w-7 items-center justify-center rounded-md px-2 text-sm outline-hidden ring-ring hover:bg-muted focus-visible:ring-2">
              Actions
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                onClick={() => {
                  setEditingProduct(row.original);
                  setDialogOpen(true);
                }}
              >
                <Pencil className="size-4" />
                Edit
              </DropdownMenuItem>
              <DropdownMenuItem
                className="text-destructive"
                onClick={() => handleDelete(row.original.id)}
              >
                <Trash2 className="size-4" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ),
    },
  ];

  function renderExpandedRow(p: ProductListItem) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <p className="text-xs font-semibold uppercase text-muted-foreground">Details</p>
          <dl className="mt-1 space-y-0.5 text-sm">
            <div><dt className="inline font-medium">Code: </dt><dd className="inline text-muted-foreground">{p.code || "—"}</dd></div>
            <div><dt className="inline font-medium">Slug: </dt><dd className="inline text-muted-foreground">{p.slug || "—"}</dd></div>
            <div><dt className="inline font-medium">ERP: </dt><dd className="inline text-muted-foreground">{p.erpCode || "—"}</dd></div>
            <div><dt className="inline font-medium">MFR: </dt><dd className="inline text-muted-foreground">{p.manufactureCode || "—"}</dd></div>
          </dl>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase text-muted-foreground">Classification</p>
          <dl className="mt-1 space-y-0.5 text-sm">
            <div><dt className="inline font-medium">Category: </dt><dd className="inline text-muted-foreground">{p.categoryName || "—"}</dd></div>
            <div><dt className="inline font-medium">Brand: </dt><dd className="inline text-muted-foreground">{p.brandName || "—"}</dd></div>
            <div><dt className="inline font-medium">Price: </dt><dd className="inline text-muted-foreground">{p.price ? `€${p.price}` : "—"}</dd></div>
          </dl>
        </div>
        <div className="sm:col-span-2 lg:col-span-1">
          <p className="text-xs font-semibold uppercase text-muted-foreground">Description</p>
          <p className="mt-1 text-sm text-muted-foreground whitespace-pre-wrap">
            {p.description || "—"}
          </p>
        </div>
      </div>
    );
  }

  return (
    <Card className="border-border shadow-sm">
      <CardHeader className="pb-2">
        <CardTitle className="text-base capitalize">{typeLabel}s</CardTitle>
      </CardHeader>
      <CardContent>
        <DataTable
          data={products}
          columns={columns}
          searchPlaceholder={`Search ${typeLabel}s...`}
          getRowId={(row) => row.id}
          renderExpandedRow={renderExpandedRow}
          pageSizeOptions={[10, 20, 50]}
          defaultPageSize={10}
          toolbar={
            <Button
              size="sm"
              onClick={() => {
                setEditingProduct(null);
                setDialogOpen(true);
              }}
            >
              <Plus className="size-4" />
              Add {typeLabel}
            </Button>
          }
        />
        <ProductFormDialog
          open={dialogOpen}
          onOpenChange={(open) => {
            setDialogOpen(open);
            if (!open) setEditingProduct(null);
          }}
          product={editingProduct}
          categories={categories}
          brands={brands}
          isService={isService}
          onSuccess={handleSuccess}
        />
      </CardContent>
    </Card>
  );
}
