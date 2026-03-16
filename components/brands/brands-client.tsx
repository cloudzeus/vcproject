"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2, ImageIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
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
import type { BrandListItem } from "@/lib/actions/brands";
import { deleteBrand } from "@/lib/actions/brands";
import { BrandFormDialog } from "./brand-form-dialog";

type Props = {
  initialBrands: BrandListItem[];
};

export function BrandsClient({ initialBrands }: Props) {
  const router = useRouter();
  const [brands, setBrands] = useState(initialBrands);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingBrand, setEditingBrand] = useState<BrandListItem | null>(null);

  useEffect(() => {
    setBrands(initialBrands);
  }, [initialBrands]);

  async function handleDelete(id: string) {
    if (!confirm("Delete this brand?")) return;
    const res = await deleteBrand(id);
    if (res.ok) router.refresh();
    else alert(res.error);
  }

  function handleSuccess() {
    setDialogOpen(false);
    setEditingBrand(null);
    router.refresh();
  }

  const columns: DataTableColumn<BrandListItem>[] = [
    {
      id: "logo",
      header: "Logo",
      size: 64,
      enableSorting: false,
      enableHiding: true,
      cell: ({ row }) =>
        row.original.logo ? (
          <img
            src={row.original.logo}
            alt={row.original.name}
            className="size-10 rounded-md border border-border object-contain"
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
                  setEditingBrand(row.original);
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

  function renderExpandedRow(b: BrandListItem) {
    return (
      <div className="flex items-center gap-4">
        {b.logo ? (
          <img
            src={b.logo}
            alt={b.name}
            className="size-16 rounded-lg border border-border object-contain"
            referrerPolicy="no-referrer"
          />
        ) : (
          <div className="flex size-16 items-center justify-center rounded-lg border border-border bg-muted">
            <ImageIcon className="size-6 text-muted-foreground" />
          </div>
        )}
        <div>
          <p className="font-medium">{b.name}</p>
          <p className="text-sm text-muted-foreground">
            {b.logo ? "Has logo" : "No logo uploaded"}
          </p>
        </div>
      </div>
    );
  }

  return (
    <Card className="border-border shadow-sm">
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Brands</CardTitle>
      </CardHeader>
      <CardContent>
        <DataTable
          data={brands}
          columns={columns}
          searchPlaceholder="Search brands..."
          getRowId={(row) => row.id}
          renderExpandedRow={renderExpandedRow}
          pageSizeOptions={[10, 20, 50]}
          defaultPageSize={10}
          toolbar={
            <Button
              size="sm"
              onClick={() => {
                setEditingBrand(null);
                setDialogOpen(true);
              }}
            >
              <Plus className="size-4" />
              Add brand
            </Button>
          }
        />
        <BrandFormDialog
          open={dialogOpen}
          onOpenChange={(open) => {
            setDialogOpen(open);
            if (!open) setEditingBrand(null);
          }}
          brand={editingBrand}
          onSuccess={handleSuccess}
        />
      </CardContent>
    </Card>
  );
}
