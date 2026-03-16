"use client";

import { useState, useEffect } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { UserListItem } from "@/lib/actions/users";
import type { DepartmentListItem } from "@/lib/actions/departments";
import { getDepartmentById, createDepartment, updateDepartment } from "@/lib/actions/departments";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  departments: DepartmentListItem[];
  users: UserListItem[];
  department: DepartmentListItem | null;
  onSuccess: () => void;
};

export function DepartmentFormDialog({
  open,
  onOpenChange,
  departments,
  users,
  department,
  onSuccess,
}: Props) {
  const [isPending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: "",
    description: "",
    parentId: "",
    managerId: "",
  });
  const [loading, setLoading] = useState(false);

  const isEdit = !!department;

  useEffect(() => {
    if (open && department) {
      setLoading(true);
      getDepartmentById(department.id).then((d) => {
        setLoading(false);
        if (d) {
          setForm({
            name: d.name,
            description: d.description ?? "",
            parentId: d.parent?.id ?? "",
            managerId: d.manager?.id ?? "",
          });
        }
      });
    } else if (open && !department) {
      setForm({
        name: "",
        description: "",
        parentId: "",
        managerId: "",
      });
    }
    if (!open) setError(null);
  }, [open, department]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setPending(true);
    const formData = new FormData();
    formData.set("name", form.name);
    formData.set("description", form.description);
    formData.set("parentId", form.parentId || "");
    formData.set("managerId", form.managerId || "");

    const result = isEdit
      ? await updateDepartment(department!.id, formData)
      : await createDepartment(formData);
    setPending(false);
    if (result.ok) onSuccess();
    else setError(result.error);
  }

  const parentOptions = departments.filter((d) => !isEdit || d.id !== department?.id);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit department" : "Add department"}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Update department name, parent, and manager."
              : "Create a new department."}
          </DialogDescription>
        </DialogHeader>
        {loading ? (
          <div className="flex min-h-[120px] items-center justify-center">
            <Loader2 className="size-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="grid gap-4">
            {error && (
              <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {error}
              </p>
            )}
            <div className="grid gap-2">
              <Label htmlFor="dept-name">Name</Label>
              <Input
                id="dept-name"
                name="name"
                value={form.name}
                onChange={(e) => setForm((s) => ({ ...s, name: e.target.value }))}
                required
                placeholder="Department name"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="dept-description">Description</Label>
              <Textarea
                id="dept-description"
                name="description"
                value={form.description}
                onChange={(e) => setForm((s) => ({ ...s, description: e.target.value }))}
                rows={3}
                placeholder="Optional description"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="dept-parent">Parent department</Label>
              <Select
                id="dept-parent"
                name="parentId"
                value={form.parentId}
                onValueChange={(v) => setForm((s) => ({ ...s, parentId: v }))}
              >
                <option value="">None</option>
                {parentOptions.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="dept-manager">Manager</Label>
              <Select
                id="dept-manager"
                name="managerId"
                value={form.managerId}
                onValueChange={(v) => setForm((s) => ({ ...s, managerId: v }))}
              >
                <option value="">No manager</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name || u.email || u.id}
                  </option>
                ))}
              </Select>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending && <Loader2 className="size-4 animate-spin" />}
                {isEdit ? "Save" : "Create"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
