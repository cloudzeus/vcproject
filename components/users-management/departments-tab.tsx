"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Plus, Pencil, Trash2 } from "lucide-react";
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
import type { UserListItem } from "@/lib/actions/users";
import type { DepartmentListItem } from "@/lib/actions/departments";
import { DepartmentFormDialog } from "./department-form-dialog";
import { deleteDepartment } from "@/lib/actions/departments";

type Props = {
  departments: DepartmentListItem[];
  users: UserListItem[];
  onDepartmentsChange: (departments: DepartmentListItem[]) => void;
};

export function DepartmentsTab({
  departments,
  users,
  onDepartmentsChange,
}: Props) {
  const router = useRouter();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingDept, setEditingDept] = useState<DepartmentListItem | null>(null);

  async function handleDelete(id: string) {
    if (!confirm("Delete this department?")) return;
    const res = await deleteDepartment(id);
    if (res.ok) router.refresh();
    else alert(res.error);
  }

  function handleSuccess() {
    setDialogOpen(false);
    setEditingDept(null);
    router.refresh();
  }

  const columns: DataTableColumn<DepartmentListItem>[] = [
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
      id: "description",
      header: "Description",
      accessorKey: "description",
      enableSorting: true,
      enableHiding: true,
      cell: ({ getValue }) => (
        <span className="max-w-[200px] truncate text-muted-foreground">
          {(getValue() as string) || "—"}
        </span>
      ),
    },
    {
      id: "parent",
      header: "Parent",
      accessorKey: "parentName",
      enableSorting: true,
      enableHiding: true,
      cell: ({ getValue }) => (
        <span className="text-muted-foreground">
          {(getValue() as string) || "—"}
        </span>
      ),
    },
    {
      id: "manager",
      header: "Manager",
      accessorKey: "managerName",
      enableSorting: true,
      enableHiding: true,
      cell: ({ getValue }) => (
        <span className="text-muted-foreground">
          {(getValue() as string) || "—"}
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
            <DropdownMenuTrigger className="inline-flex h-7 min-w-7 items-center justify-center rounded-md px-2 text-sm outline-hidden ring-ring hover:bg-muted focus-visible:ring-2 disabled:pointer-events-none disabled:opacity-50">
              Actions
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                onClick={() => {
                  setEditingDept(row.original);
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

  function renderExpandedRow(dept: DepartmentListItem) {
    return (
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <p className="text-xs font-semibold uppercase text-muted-foreground">Details</p>
          <dl className="mt-1 space-y-0.5 text-sm">
            <div><dt className="inline font-medium">Name: </dt><dd className="inline text-muted-foreground">{dept.name}</dd></div>
            <div><dt className="inline font-medium">Parent: </dt><dd className="inline text-muted-foreground">{dept.parentName || "—"}</dd></div>
            <div><dt className="inline font-medium">Manager: </dt><dd className="inline text-muted-foreground">{dept.managerName || "—"}</dd></div>
          </dl>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase text-muted-foreground">Description</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {dept.description || "—"}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <DataTable
        data={departments}
        columns={columns}
        searchPlaceholder="Search departments..."
        getRowId={(row) => row.id}
        renderExpandedRow={renderExpandedRow}
        pageSizeOptions={[10, 20, 50]}
        defaultPageSize={10}
        toolbar={
          <Button
            size="sm"
            onClick={() => {
              setEditingDept(null);
              setDialogOpen(true);
            }}
          >
            <Plus className="size-4" />
            Add department
          </Button>
        }
      />
      <DepartmentFormDialog
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) setEditingDept(null);
        }}
        departments={departments}
        users={users}
        department={editingDept}
        onSuccess={handleSuccess}
      />
    </div>
  );
}
