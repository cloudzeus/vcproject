"use client";

import { useState, useEffect } from "react";
import {
  Loader2,
  Plus,
  Pencil,
  Trash2,
  AlertTriangle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { ContactListItem } from "@/lib/actions/contacts";
import type { ProductListItem } from "@/lib/actions/products";
import type { CustomerProductItem } from "@/lib/actions/customer-products";
import {
  getCustomerProducts,
  addCustomerProduct,
  updateCustomerProduct,
  deleteCustomerProduct,
} from "@/lib/actions/customer-products";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  contact: ContactListItem;
  products: ProductListItem[];
};

function formatDate(d: Date | null): string {
  if (!d) return "—";
  return new Date(d).toLocaleDateString();
}

function isExpired(d: Date | null): boolean {
  if (!d) return false;
  return new Date(d) < new Date();
}

function toInputDate(d: Date | null): string {
  if (!d) return "";
  return new Date(d).toISOString().split("T")[0];
}

export function CustomerProductsDialog({
  open,
  onOpenChange,
  contact,
  products,
}: Props) {
  const [items, setItems] = useState<CustomerProductItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isPending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [formProductId, setFormProductId] = useState("");
  const [formSerial, setFormSerial] = useState("");
  const [formWarranty, setFormWarranty] = useState("");

  useEffect(() => {
    if (open) {
      setLoading(true);
      setShowForm(false);
      setEditingId(null);
      setError(null);
      getCustomerProducts(contact.id).then((list) => {
        setItems(list);
        setLoading(false);
      });
    }
  }, [open, contact.id]);

  function resetForm() {
    setFormProductId("");
    setFormSerial("");
    setFormWarranty("");
    setEditingId(null);
    setShowForm(false);
    setError(null);
  }

  function startEdit(item: CustomerProductItem) {
    setFormProductId(item.productId);
    setFormSerial(item.serialNumber ?? "");
    setFormWarranty(toInputDate(item.warrantyExpires));
    setEditingId(item.id);
    setShowForm(true);
    setError(null);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!formProductId) {
      setError("Select a product");
      return;
    }
    setPending(true);
    setError(null);

    const formData = new FormData();
    formData.set("productId", formProductId);
    formData.set("serialNumber", formSerial);
    formData.set("warrantyExpires", formWarranty);

    const result = editingId
      ? await updateCustomerProduct(editingId, formData)
      : await addCustomerProduct(contact.id, formData);

    if (result.ok) {
      const updated = await getCustomerProducts(contact.id);
      setItems(updated);
      resetForm();
    } else {
      setError(result.error);
    }
    setPending(false);
  }

  async function handleDelete(id: string) {
    if (!confirm("Remove this product from customer?")) return;
    const result = await deleteCustomerProduct(id);
    if (result.ok) {
      setItems((prev) => prev.filter((i) => i.id !== id));
    } else {
      alert(result.error);
    }
  }

  const availableProducts = products.filter((p) => !p.isService);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Products — {contact.name}</DialogTitle>
          <DialogDescription>
            Manage products associated with this customer.
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="size-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex justify-end">
              {!showForm && (
                <Button
                  size="sm"
                  onClick={() => {
                    resetForm();
                    setShowForm(true);
                  }}
                >
                  <Plus className="size-4" />
                  Add product
                </Button>
              )}
            </div>

            {showForm && (
              <form
                onSubmit={handleSubmit}
                className="rounded-lg border border-border bg-muted/30 p-4 space-y-3"
              >
                {error && (
                  <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
                    {error}
                  </p>
                )}
                <div className="grid gap-2">
                  <Label>Product</Label>
                  <Select
                    value={formProductId}
                    onValueChange={setFormProductId}
                  >
                    <option value="">Select a product...</option>
                    {availableProducts.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                        {p.code ? ` (${p.code})` : ""}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="grid gap-2">
                    <Label>Serial Number</Label>
                    <Input
                      value={formSerial}
                      onChange={(e) => setFormSerial(e.target.value)}
                      placeholder="Optional"
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label>Warranty Expires</Label>
                    <Input
                      type="date"
                      value={formWarranty}
                      onChange={(e) => setFormWarranty(e.target.value)}
                    />
                  </div>
                </div>
                <div className="flex gap-2 justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={resetForm}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" size="sm" disabled={isPending}>
                    {isPending && (
                      <Loader2 className="size-4 animate-spin" />
                    )}
                    {editingId ? "Save" : "Add"}
                  </Button>
                </div>
              </form>
            )}

            <div className="rounded-md border border-border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Product</TableHead>
                    <TableHead>Code</TableHead>
                    <TableHead>Serial Number</TableHead>
                    <TableHead>Warranty Expires</TableHead>
                    <TableHead className="w-[100px] text-right">
                      Actions
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={5}
                        className="h-20 text-center text-muted-foreground"
                      >
                        No products associated with this customer.
                      </TableCell>
                    </TableRow>
                  ) : (
                    items.map((item) => (
                      <TableRow key={item.id}>
                        <TableCell className="font-medium">
                          {item.productName}
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {item.productCode || "—"}
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {item.serialNumber || "—"}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1.5">
                            <span
                              className={
                                isExpired(item.warrantyExpires)
                                  ? "text-destructive"
                                  : "text-muted-foreground"
                              }
                            >
                              {formatDate(item.warrantyExpires)}
                            </span>
                            {isExpired(item.warrantyExpires) && (
                              <Badge
                                variant="destructive"
                                className="text-[10px] px-1.5 py-0"
                              >
                                <AlertTriangle className="mr-0.5 size-3" />
                                Expired
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1">
                            <button
                              type="button"
                              className="flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-muted"
                              onClick={() => startEdit(item)}
                            >
                              <Pencil className="size-3.5" />
                            </button>
                            <button
                              type="button"
                              className="flex size-7 items-center justify-center rounded-md text-destructive hover:bg-destructive/10"
                              onClick={() => handleDelete(item.id)}
                            >
                              <Trash2 className="size-3.5" />
                            </button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
