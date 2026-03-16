"use client";

import { useState, useEffect } from "react";
import { Loader2, Plus, Trash2, Package, ShoppingCart } from "lucide-react";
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
import type { ProjectListItem, ProjectItemDetail } from "@/lib/actions/projects";
import type { ProductListItem } from "@/lib/actions/products";
import {
  getProjectItems,
  addProjectItem,
  deleteProjectItem,
} from "@/lib/actions/projects";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  project: ProjectListItem;
  allProducts: ProductListItem[];
};

export function ProjectItemsDialog({
  open,
  onOpenChange,
  project,
  allProducts,
}: Props) {
  const [items, setItems] = useState<ProjectItemDetail[]>([]);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [isPending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [formProductId, setFormProductId] = useState("");
  const [formQuantity, setFormQuantity] = useState("1");
  const [formNote, setFormNote] = useState("");

  useEffect(() => {
    if (open) {
      setLoading(true);
      setShowForm(false);
      setError(null);
      getProjectItems(project.id).then((list) => {
        setItems(list);
        setLoading(false);
      });
    }
  }, [open, project.id]);

  function resetForm() {
    setFormProductId("");
    setFormQuantity("1");
    setFormNote("");
    setShowForm(false);
    setError(null);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!formProductId) {
      setError("Select a product or service");
      return;
    }
    setPending(true);
    setError(null);

    const formData = new FormData();
    formData.set("productId", formProductId);
    formData.set("quantity", formQuantity);
    formData.set("note", formNote);

    const result = await addProjectItem(project.id, formData);
    if (result.ok) {
      const updated = await getProjectItems(project.id);
      setItems(updated);
      resetForm();
    } else {
      setError(result.error);
    }
    setPending(false);
  }

  async function handleDelete(id: string) {
    if (!confirm("Remove this item?")) return;
    const result = await deleteProjectItem(id);
    if (result.ok) {
      setItems((prev) => prev.filter((i) => i.id !== id));
    } else {
      alert(result.error);
    }
  }

  const productOptions = allProducts.filter((p) => !p.isService);
  const serviceOptions = allProducts.filter((p) => p.isService);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Items — {project.name}</DialogTitle>
          <DialogDescription>
            Products and services associated with this project.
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
                <Button size="sm" onClick={() => { resetForm(); setShowForm(true); }}>
                  <Plus className="size-4" />
                  Add item
                </Button>
              )}
            </div>

            {showForm && (
              <form onSubmit={handleSubmit} className="rounded-lg border border-border bg-muted/30 p-4 space-y-3">
                {error && (
                  <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>
                )}
                <div className="grid gap-2">
                  <Label>Product or Service</Label>
                  <Select value={formProductId} onValueChange={setFormProductId}>
                    <option value="">Select...</option>
                    {productOptions.length > 0 && (
                      <optgroup label="Products">
                        {productOptions.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}{p.code ? ` (${p.code})` : ""}
                          </option>
                        ))}
                      </optgroup>
                    )}
                    {serviceOptions.length > 0 && (
                      <optgroup label="Services">
                        {serviceOptions.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}{p.code ? ` (${p.code})` : ""}
                          </option>
                        ))}
                      </optgroup>
                    )}
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="grid gap-2">
                    <Label>Quantity</Label>
                    <Input
                      type="number"
                      min="1"
                      value={formQuantity}
                      onChange={(e) => setFormQuantity(e.target.value)}
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label>Note</Label>
                    <Input
                      value={formNote}
                      onChange={(e) => setFormNote(e.target.value)}
                      placeholder="Optional note"
                    />
                  </div>
                </div>
                <div className="flex gap-2 justify-end">
                  <Button type="button" variant="outline" size="sm" onClick={resetForm}>Cancel</Button>
                  <Button type="submit" size="sm" disabled={isPending}>
                    {isPending && <Loader2 className="size-4 animate-spin" />}
                    Add
                  </Button>
                </div>
              </form>
            )}

            <div className="rounded-md border border-border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Type</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Code</TableHead>
                    <TableHead>Qty</TableHead>
                    <TableHead>Note</TableHead>
                    <TableHead className="w-[60px] text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="h-20 text-center text-muted-foreground">
                        No items yet. Add products or services to this project.
                      </TableCell>
                    </TableRow>
                  ) : (
                    items.map((item) => (
                      <TableRow key={item.id}>
                        <TableCell>
                          {item.isService ? (
                            <Badge variant="secondary" className="gap-1">
                              <ShoppingCart className="size-3" />
                              Service
                            </Badge>
                          ) : (
                            <Badge variant="default" className="gap-1">
                              <Package className="size-3" />
                              Product
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="font-medium">{item.productName}</TableCell>
                        <TableCell className="text-muted-foreground">{item.productCode || "—"}</TableCell>
                        <TableCell className="tabular-nums">{item.quantity}</TableCell>
                        <TableCell className="max-w-[150px] truncate text-muted-foreground">{item.note || "—"}</TableCell>
                        <TableCell className="text-right">
                          <button
                            type="button"
                            className="flex size-7 items-center justify-center rounded-md text-destructive hover:bg-destructive/10"
                            onClick={() => handleDelete(item.id)}
                          >
                            <Trash2 className="size-3.5" />
                          </button>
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
