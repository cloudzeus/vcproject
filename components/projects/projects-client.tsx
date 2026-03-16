"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Plus, Pencil, Trash2, ListChecks, ClipboardList, FolderOpen, Copy } from "lucide-react";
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
import type { ProjectListItem } from "@/lib/actions/projects";
import type { ProjectTemplateItem } from "@/lib/actions/projects";
import type { ContactListItem } from "@/lib/actions/contacts";
import type { UserListItem } from "@/lib/actions/users";
import type { ProductListItem } from "@/lib/actions/products";
import { deleteProject } from "@/lib/actions/projects";
import { ProjectFormDialog } from "./project-form-dialog";
import { ProjectItemsDialog } from "./project-items-dialog";
import { ProjectTasksDialog } from "./project-tasks-dialog";
import { ProjectFilesDialog } from "./project-files-dialog";
import { ProjectExpandedRow } from "./project-expanded-row";
import { MakeTemplateDialog } from "./make-template-dialog";

type Props = {
  initialProjects: ProjectListItem[];
  customers: ContactListItem[];
  users: UserListItem[];
  templates: ProjectTemplateItem[];
  allProducts: ProductListItem[];
};

const statusColors: Record<string, string> = {
  assigned: "bg-slate-500/15 text-slate-700",
  started: "bg-amber-500/15 text-amber-700",
  in_progress: "bg-blue-500/15 text-blue-700",
  completed: "bg-emerald-500/15 text-emerald-700",
};

function formatDate(d: Date | null): string {
  if (!d) return "—";
  const date = new Date(d);
  const day = String(date.getUTCDate()).padStart(2, "0");
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const year = String(date.getUTCFullYear());
  return `${day}/${month}/${year}`;
}

function getEndDateBadgeClass(endDate: Date | null, status: string): string {
  if (!endDate) return "bg-muted text-muted-foreground border-border";
  if (status === "completed") return "bg-emerald-500/15 text-emerald-700 border-emerald-500/20";
  const now = new Date();
  const end = new Date(endDate);
  const daysLeft = Math.ceil((end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  if (daysLeft < 0) return "bg-rose-500/15 text-rose-700 border-rose-500/20";
  if (daysLeft <= 7) return "bg-amber-500/15 text-amber-700 border-amber-500/20";
  return "bg-sky-500/15 text-sky-700 border-sky-500/20";
}

export function ProjectsClient({
  initialProjects,
  customers,
  users,
  templates,
  allProducts,
}: Props) {
  const router = useRouter();
  const [projects, setProjects] = useState(initialProjects);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<ProjectListItem | null>(null);
  const [itemsProject, setItemsProject] = useState<ProjectListItem | null>(null);
  const [tasksProject, setTasksProject] = useState<ProjectListItem | null>(null);
  const [filesProject, setFilesProject] = useState<ProjectListItem | null>(null);
  const [templateProject, setTemplateProject] = useState<ProjectListItem | null>(null);

  useEffect(() => {
    setProjects(initialProjects);
  }, [initialProjects]);

  async function handleDelete(id: string) {
    if (!confirm("Delete this project?")) return;
    const res = await deleteProject(id);
    if (res.ok) router.refresh();
    else alert(res.error);
  }

  function handleSuccess() {
    setDialogOpen(false);
    setEditingProject(null);
    router.refresh();
  }

  const columns: DataTableColumn<ProjectListItem>[] = [
    {
      id: "name",
      header: "Name",
      accessorKey: "name",
      enableSorting: true,
      enableHiding: true,
      cell: ({ row }) => (
        <Link
          href={`/dashboard/projects/${row.original.id}`}
          className="font-medium text-foreground hover:text-primary hover:underline"
          onClick={(e) => e.stopPropagation()}
        >
          {row.original.name}
        </Link>
      ),
    },
    {
      id: "status",
      header: "Status",
      accessorKey: "status",
      enableSorting: true,
      enableHiding: true,
      cell: ({ row }) => (
        <Badge
          variant="outline"
          className={statusColors[row.original.status] ?? ""}
        >
          {row.original.status.replace("_", " ")}
        </Badge>
      ),
    },
    {
      id: "customer",
      header: "Customer",
      accessorFn: (row) => row.customerName ?? "",
      enableSorting: true,
      enableHiding: true,
      cell: ({ row }) => (
        <span className="text-sm">{row.original.customerName || "—"}</span>
      ),
    },
    {
      id: "assignedTo",
      header: "Assigned To",
      accessorFn: (row) => row.assignedToName ?? "",
      enableSorting: true,
      enableHiding: true,
      cell: ({ row }) => (
        <span className="text-muted-foreground">{row.original.assignedToName || "—"}</span>
      ),
    },
    {
      id: "dates",
      header: "Dates",
      enableSorting: false,
      enableHiding: true,
      cell: ({ row }) => (
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant="outline" className="bg-indigo-500/15 text-indigo-700 border-indigo-500/20">
            Start: {formatDate(row.original.startDate)}
          </Badge>
          <Badge
            variant="outline"
            className={getEndDateBadgeClass(row.original.endDate, row.original.status)}
          >
            End: {formatDate(row.original.endDate)}
          </Badge>
        </div>
      ),
    },
    {
      id: "completion",
      header: "Completion",
      accessorFn: (row) => row.completion,
      enableSorting: true,
      enableHiding: true,
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <div className="h-2 w-16 rounded-full bg-muted overflow-hidden">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all"
              style={{ width: `${row.original.completion}%` }}
            />
          </div>
          <span className="tabular-nums text-xs text-muted-foreground">{row.original.completion}%</span>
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
              <DropdownMenuItem onClick={() => { setEditingProject(row.original); setDialogOpen(true); }}>
                <Pencil className="size-4" />
                Edit
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setTasksProject(row.original)}>
                <ClipboardList className="size-4" />
                Tasks
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setItemsProject(row.original)}>
                <ListChecks className="size-4" />
                Items
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setFilesProject(row.original)}>
                <FolderOpen className="size-4" />
                Files
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setTemplateProject(row.original)}>
                <Copy className="size-4" />
                Make Template
              </DropdownMenuItem>
              <DropdownMenuItem className="text-destructive" onClick={() => handleDelete(row.original.id)}>
                <Trash2 className="size-4" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ),
    },
  ];

  function renderExpandedRow(p: ProjectListItem) {
    return <ProjectExpandedRow project={p} />;
  }

  return (
    <Card className="border-border shadow-sm">
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Projects</CardTitle>
      </CardHeader>
      <CardContent>
        <DataTable
          data={projects}
          columns={columns}
          searchPlaceholder="Search projects..."
          getRowId={(row) => row.id}
          renderExpandedRow={renderExpandedRow}
          pageSizeOptions={[10, 20, 50]}
          defaultPageSize={10}
          toolbar={
            <Button
              size="sm"
              onClick={() => { setEditingProject(null); setDialogOpen(true); }}
            >
              <Plus className="size-4" />
              New project
            </Button>
          }
        />
        <ProjectFormDialog
          open={dialogOpen}
          onOpenChange={(open) => { setDialogOpen(open); if (!open) setEditingProject(null); }}
          project={editingProject}
          customers={customers}
          users={users}
          templates={templates}
          onSuccess={handleSuccess}
        />
        {itemsProject && (
          <ProjectItemsDialog
            open={!!itemsProject}
            onOpenChange={(open) => { if (!open) { setItemsProject(null); router.refresh(); } }}
            project={itemsProject}
            allProducts={allProducts}
          />
        )}
        {tasksProject && (
          <ProjectTasksDialog
            open={!!tasksProject}
            onOpenChange={(open) => { if (!open) { setTasksProject(null); router.refresh(); } }}
            project={tasksProject}
            users={users}
          />
        )}
        {filesProject && (
          <ProjectFilesDialog
            open={!!filesProject}
            onOpenChange={(open) => { if (!open) { setFilesProject(null); router.refresh(); } }}
            project={filesProject}
          />
        )}
        {templateProject && (
          <MakeTemplateDialog
            open={!!templateProject}
            onOpenChange={(open) => {
              if (!open) setTemplateProject(null);
            }}
            project={templateProject}
            onSuccess={() => {
              setTemplateProject(null);
              router.refresh();
            }}
          />
        )}
      </CardContent>
    </Card>
  );
}
