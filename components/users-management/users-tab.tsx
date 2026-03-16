"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Plus, Pencil, Trash2, UserCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
import type { UserListItem } from "@/lib/actions/users";
import type { DepartmentListItem } from "@/lib/actions/departments";
import { UserFormDialog } from "./user-form-dialog";
import { UserExpandedRow } from "./user-expanded-row";
import { deleteUser } from "@/lib/actions/users";

type Props = {
  users: UserListItem[];
  departments: DepartmentListItem[];
  onUsersChange: (users: UserListItem[]) => void;
};

export function UsersTab({
  users,
  departments,
  onUsersChange,
}: Props) {
  const router = useRouter();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserListItem | null>(null);

  async function handleDelete(id: string) {
    if (!confirm("Delete this user?")) return;
    const res = await deleteUser(id);
    if (res.ok) router.refresh();
    else alert(res.error);
  }

  function handleSuccess() {
    setDialogOpen(false);
    setEditingUser(null);
    router.refresh();
  }

  const columns: DataTableColumn<UserListItem>[] = [
    {
      id: "avatar",
      header: "Avatar",
      size: 64,
      enableSorting: false,
      enableHiding: true,
      accessorFn: (row) => row.name ?? row.email ?? "",
      cell: ({ row }) => (
        <Avatar size="sm" className="size-8">
          <AvatarImage
            src={row.original.avatar ?? row.original.image ?? undefined}
            alt={row.original.name ?? undefined}
          />
          <AvatarFallback>
            <UserCircle className="size-4 text-muted-foreground" />
          </AvatarFallback>
        </Avatar>
      ),
    },
    {
      id: "name",
      header: "Name",
      accessorKey: "name",
      enableSorting: true,
      enableHiding: true,
      cell: ({ getValue }) => (
        <span className="font-medium">{getValue() as string || "—"}</span>
      ),
    },
    {
      id: "email",
      header: "Email",
      accessorKey: "email",
      enableSorting: true,
      enableHiding: true,
      cell: ({ getValue }) => (
        <span className="text-muted-foreground">{getValue() as string || "—"}</span>
      ),
    },
    {
      id: "department",
      header: "Department",
      accessorFn: (row) => row.departmentName ?? "",
      enableSorting: true,
      enableHiding: true,
      cell: ({ row }) => (
        <span className="text-sm">
          {row.original.departmentName || "—"}
        </span>
      ),
    },
    {
      id: "role",
      header: "Role",
      accessorKey: "role",
      enableSorting: true,
      enableHiding: true,
      cell: ({ row }) => (
        <Badge
          variant={row.original.role === "admin" ? "default" : "secondary"}
        >
          {row.original.role}
        </Badge>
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
                  setEditingUser(row.original);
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

  function renderExpandedRow(user: UserListItem) {
    return <UserExpandedRow user={user} />;
  }

  return (
    <div className="space-y-4">
      <DataTable
        data={users}
        columns={columns}
        searchPlaceholder="Search users..."
        getRowId={(row) => row.id}
        renderExpandedRow={renderExpandedRow}
        pageSizeOptions={[10, 20, 50]}
        defaultPageSize={10}
        toolbar={
          <Button
            size="sm"
            onClick={() => {
              setEditingUser(null);
              setDialogOpen(true);
            }}
          >
            <Plus className="size-4" />
            Add user
          </Button>
        }
      />
      <UserFormDialog
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) setEditingUser(null);
        }}
        departments={departments}
        user={editingUser}
        onSuccess={handleSuccess}
      />
    </div>
  );
}
