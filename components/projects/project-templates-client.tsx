"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  DataTable,
  type DataTableColumn,
} from "@/components/ui/data-table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { deleteProjectTemplate, type ProjectTemplateItem } from "@/lib/actions/projects";

type Props = {
  initialTemplates: ProjectTemplateItem[];
};

function formatDate(d: Date): string {
  return new Date(d).toLocaleDateString();
}

export function ProjectTemplatesClient({ initialTemplates }: Props) {
  const router = useRouter();
  const [templates] = useState(initialTemplates);

  async function handleDelete(id: string) {
    if (!confirm("Delete this template?")) return;
    const res = await deleteProjectTemplate(id);
    if (res.ok) router.refresh();
    else alert(res.error);
  }

  const columns: DataTableColumn<ProjectTemplateItem>[] = [
    {
      id: "name",
      header: "Name",
      accessorKey: "name",
      enableSorting: true,
      enableHiding: true,
    },
    {
      id: "description",
      header: "Description",
      accessorFn: (row) => row.description ?? "",
      enableSorting: false,
      enableHiding: true,
      cell: ({ row }) => (
        <span className="line-clamp-1 text-sm text-muted-foreground">
          {row.original.description || "—"}
        </span>
      ),
    },
    {
      id: "taskCount",
      header: "Tasks",
      accessorFn: (row) => row.taskCount,
      enableSorting: true,
      enableHiding: true,
    },
    {
      id: "createdAt",
      header: "Created",
      accessorFn: (row) => row.createdAt,
      enableSorting: true,
      enableHiding: true,
      cell: ({ row }) => (
        <span className="text-muted-foreground">{formatDate(row.original.createdAt)}</span>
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

  return (
    <Card className="border-border shadow-sm">
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Project Templates</CardTitle>
      </CardHeader>
      <CardContent>
        <DataTable
          data={templates}
          columns={columns}
          searchPlaceholder="Search templates..."
          getRowId={(row) => row.id}
          renderExpandedRow={(row) => (
            <div className="space-y-2 text-sm">
              <p className="text-xs font-semibold uppercase text-muted-foreground">
                Description
              </p>
              <p className="text-muted-foreground">{row.description || "—"}</p>
            </div>
          )}
          pageSizeOptions={[10, 20, 50]}
          defaultPageSize={10}
          toolbar={
            <Button variant="outline" size="sm" onClick={() => router.push("/dashboard/projects")}>
              Go to Projects
            </Button>
          }
        />
      </CardContent>
    </Card>
  );
}
