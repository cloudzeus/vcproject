"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2, ImageIcon, PackageSearch } from "lucide-react";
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
import type { ContactListItem } from "@/lib/actions/contacts";
import type { ProductListItem } from "@/lib/actions/products";
import { deleteContact } from "@/lib/actions/contacts";
import { ContactFormDialog } from "./contact-form-dialog";
import { CustomerProductsDialog } from "./customer-products-dialog";

type Props = {
  initialContacts: ContactListItem[];
  products?: ProductListItem[];
  type: "customer" | "supplier";
};

export function ContactsClient({ initialContacts, products = [], type }: Props) {
  const router = useRouter();
  const [contacts, setContacts] = useState(initialContacts);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingContact, setEditingContact] = useState<ContactListItem | null>(null);
  const [productsDialogContact, setProductsDialogContact] = useState<ContactListItem | null>(null);

  useEffect(() => {
    setContacts(initialContacts);
  }, [initialContacts]);

  async function handleDelete(id: string) {
    if (!confirm(`Delete this ${type}?`)) return;
    const res = await deleteContact(id);
    if (res.ok) router.refresh();
    else alert(res.error);
  }

  function handleSuccess() {
    setDialogOpen(false);
    setEditingContact(null);
    router.refresh();
  }

  const columns: DataTableColumn<ContactListItem>[] = [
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
      id: "afm",
      header: "AFM",
      accessorKey: "afm",
      enableSorting: true,
      enableHiding: true,
      cell: ({ getValue }) => (
        <span className="text-muted-foreground">{(getValue() as string) || "—"}</span>
      ),
    },
    {
      id: "email",
      header: "Email",
      accessorKey: "email",
      enableSorting: true,
      enableHiding: true,
      cell: ({ getValue }) => (
        <span className="text-muted-foreground">{(getValue() as string) || "—"}</span>
      ),
    },
    {
      id: "phone",
      header: "Phone",
      accessorFn: (row) => row.phone01 ?? "",
      enableSorting: true,
      enableHiding: true,
      cell: ({ row }) => (
        <span className="text-muted-foreground">{row.original.phone01 || "—"}</span>
      ),
    },
    {
      id: "type",
      header: "Type",
      enableSorting: false,
      enableHiding: true,
      cell: ({ row }) => (
        <div className="flex gap-1">
          {row.original.isCustomer && <Badge variant="default">Customer</Badge>}
          {row.original.isSupplier && <Badge variant="secondary">Supplier</Badge>}
        </div>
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
                  setEditingContact(row.original);
                  setDialogOpen(true);
                }}
              >
                <Pencil className="size-4" />
                Edit
              </DropdownMenuItem>
              {type === "customer" && row.original.isCustomer && (
                <DropdownMenuItem
                  onClick={() => setProductsDialogContact(row.original)}
                >
                  <PackageSearch className="size-4" />
                  Products
                </DropdownMenuItem>
              )}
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

  function renderExpandedRow(c: ContactListItem) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <p className="text-xs font-semibold uppercase text-muted-foreground">Contact</p>
          <dl className="mt-1 space-y-0.5 text-sm">
            <div><dt className="inline font-medium">Name: </dt><dd className="inline text-muted-foreground">{c.name}</dd></div>
            <div><dt className="inline font-medium">AFM: </dt><dd className="inline text-muted-foreground">{c.afm || "—"}</dd></div>
            <div><dt className="inline font-medium">Email: </dt><dd className="inline text-muted-foreground">{c.email || "—"}</dd></div>
          </dl>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase text-muted-foreground">Phones</p>
          <dl className="mt-1 space-y-0.5 text-sm">
            <div><dt className="inline font-medium">Phone 1: </dt><dd className="inline text-muted-foreground">{c.phone01 || "—"}</dd></div>
            <div><dt className="inline font-medium">Phone 2: </dt><dd className="inline text-muted-foreground">{c.phone02 || "—"}</dd></div>
          </dl>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase text-muted-foreground">Address</p>
          <dl className="mt-1 space-y-0.5 text-sm">
            <div><dd className="text-muted-foreground">{c.address || "—"}</dd></div>
            <div><dd className="text-muted-foreground">{[c.city, c.country].filter(Boolean).join(", ") || "—"}</dd></div>
          </dl>
        </div>
      </div>
    );
  }

  return (
    <Card className="border-border shadow-sm">
      <CardHeader className="pb-2">
        <CardTitle className="text-base capitalize">{type}s</CardTitle>
      </CardHeader>
      <CardContent>
        <DataTable
          data={contacts}
          columns={columns}
          searchPlaceholder={`Search ${type}s...`}
          getRowId={(row) => row.id}
          renderExpandedRow={renderExpandedRow}
          pageSizeOptions={[10, 20, 50]}
          defaultPageSize={10}
          toolbar={
            <Button
              size="sm"
              onClick={() => {
                setEditingContact(null);
                setDialogOpen(true);
              }}
            >
              <Plus className="size-4" />
              Add {type}
            </Button>
          }
        />
        <ContactFormDialog
          open={dialogOpen}
          onOpenChange={(open) => {
            setDialogOpen(open);
            if (!open) setEditingContact(null);
          }}
          contact={editingContact}
          defaultType={type}
          onSuccess={handleSuccess}
        />
        {productsDialogContact && (
          <CustomerProductsDialog
            open={!!productsDialogContact}
            onOpenChange={(open) => {
              if (!open) setProductsDialogContact(null);
            }}
            contact={productsDialogContact}
            products={products}
          />
        )}
      </CardContent>
    </Card>
  );
}
