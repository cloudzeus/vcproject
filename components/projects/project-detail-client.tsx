"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  User,
  Building2,
  CheckCircle2,
  Plus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import type { KanbanTask } from "@/lib/actions/project-tasks";
import type { UserListItem } from "@/lib/actions/users";
import { createTask, getProjectTasksFlat } from "@/lib/actions/project-tasks";
import { KanbanBoard } from "./kanban-board";
import { TaskEditDialog } from "./task-edit-dialog";

const statusColors: Record<string, string> = {
  assigned: "bg-slate-500/15 text-slate-700",
  started: "bg-amber-500/15 text-amber-700",
  in_progress: "bg-blue-500/15 text-blue-700",
  completed: "bg-emerald-500/15 text-emerald-700",
};

type ProjectInfo = {
  id: string;
  name: string;
  description: string | null;
  startDate: Date | null;
  endDate: Date | null;
  status: string;
  completion: number;
  address: string | null;
  zip: string | null;
  city: string | null;
  country: string | null;
  lat: number | null;
  lng: number | null;
  customerName: string | null;
  assignedToName: string | null;
  assigneeName: string | null;
  itemCount: number;
  fileCount: number;
  taskCount: number;
};

type Props = {
  project: ProjectInfo;
  initialTasks: KanbanTask[];
  users: UserListItem[];
};

function formatDate(d: Date | null): string {
  if (!d) return "—";
  return new Date(d).toLocaleDateString();
}

export function ProjectDetailClient({ project, initialTasks, users }: Props) {
  const router = useRouter();
  const [tasks, setTasks] = useState(initialTasks);
  const [editTask, setEditTask] = useState<KanbanTask | null>(null);

  const [showNewTask, setShowNewTask] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newAssigned, setNewAssigned] = useState("");
  const [creating, setCreating] = useState(false);

  const reload = useCallback(async () => {
    const updated = await getProjectTasksFlat(project.id);
    setTasks(updated);
    router.refresh();
  }, [project.id, router]);

  async function handleCreateTask(e: React.FormEvent) {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setCreating(true);
    await createTask(project.id, {
      title: newTitle,
      description: newDesc,
      assignedToId: newAssigned || undefined,
    });
    setNewTitle("");
    setNewDesc("");
    setNewAssigned("");
    setShowNewTask(false);
    setCreating(false);
    await reload();
  }

  const pending = tasks.filter((t) => t.status === "pending").length;
  const inProgress = tasks.filter((t) => t.status === "in_progress").length;
  const completed = tasks.filter((t) => t.status === "completed").length;

  return (
    <div className="flex flex-1 flex-col gap-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <Button variant="ghost" size="icon-sm" render={<Link href="/dashboard/projects" />}>
            <ArrowLeft className="size-4" />
          </Button>
          <div>
            <h1 className="text-lg font-semibold">{project.name}</h1>
            {project.description && (
              <p className="mt-1 text-sm text-muted-foreground max-w-xl">{project.description}</p>
            )}
          </div>
        </div>
        <Badge variant="outline" className={statusColors[project.status] ?? ""}>
          {project.status.replace("_", " ")}
        </Badge>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
        <Card size="sm">
          <CardContent className="flex items-center gap-2 py-2">
            <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10">
              <CheckCircle2 className="size-4 text-primary" />
            </div>
            <div>
              <p className="text-lg font-semibold tabular-nums">{project.completion}%</p>
              <p className="text-[10px] text-muted-foreground">Completion</p>
            </div>
          </CardContent>
        </Card>
        <Card size="sm">
          <CardContent className="flex items-center gap-2 py-2">
            <div>
              <p className="text-lg font-semibold tabular-nums">{tasks.length}</p>
              <p className="text-[10px] text-muted-foreground">Total tasks</p>
            </div>
          </CardContent>
        </Card>
        <Card size="sm">
          <CardContent className="flex items-center gap-2 py-2">
            <div className="h-2 w-2 rounded-full bg-slate-400" />
            <div>
              <p className="text-sm font-semibold tabular-nums">{pending}</p>
              <p className="text-[10px] text-muted-foreground">Pending</p>
            </div>
          </CardContent>
        </Card>
        <Card size="sm">
          <CardContent className="flex items-center gap-2 py-2">
            <div className="h-2 w-2 rounded-full bg-amber-400" />
            <div>
              <p className="text-sm font-semibold tabular-nums">{inProgress}</p>
              <p className="text-[10px] text-muted-foreground">In Progress</p>
            </div>
          </CardContent>
        </Card>
        <Card size="sm">
          <CardContent className="flex items-center gap-2 py-2">
            <div className="h-2 w-2 rounded-full bg-emerald-400" />
            <div>
              <p className="text-sm font-semibold tabular-nums">{completed}</p>
              <p className="text-[10px] text-muted-foreground">Completed</p>
            </div>
          </CardContent>
        </Card>
        <Card size="sm">
          <CardContent className="flex flex-col justify-center py-2">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Calendar className="size-3" />
              {formatDate(project.startDate)} → {formatDate(project.endDate)}
            </div>
            <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
              {project.customerName && <><Building2 className="size-3" />{project.customerName}</>}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Location & Map */}
      {(project.address || project.lat) && (
        <div className="grid gap-4 md:grid-cols-2">
          <Card size="sm">
            <CardContent className="py-3 space-y-1">
              <p className="text-xs font-semibold uppercase text-muted-foreground">Location</p>
              {project.address && <p className="text-sm">{project.address}</p>}
              <p className="text-sm text-muted-foreground">
                {[project.zip, project.city, project.country].filter(Boolean).join(", ")}
              </p>
            </CardContent>
          </Card>
          {project.lat && project.lng && (
            <div className="overflow-hidden rounded-xl border border-border">
              <iframe
                title="Project location"
                width="100%"
                height="200"
                style={{ border: 0 }}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                src={`https://www.google.com/maps?q=${project.lat},${project.lng}&z=15&output=embed`}
              />
            </div>
          )}
        </div>
      )}

      {/* Progress bar */}
      <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
        <div
          className="h-full rounded-full bg-emerald-500 transition-all duration-500"
          style={{ width: `${project.completion}%` }}
        />
      </div>

      {/* Quick add task */}
      <div className="flex items-center gap-2">
        {showNewTask ? (
          <form onSubmit={handleCreateTask} className="flex flex-1 items-end gap-3 rounded-lg border border-border bg-card p-3">
            <div className="flex-1 grid gap-2">
              <Input
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Task title..."
                required
                autoFocus
              />
            </div>
            <Select value={newAssigned} onValueChange={setNewAssigned} className="w-[180px]">
              <option value="">Unassigned</option>
              {users.map((u) => <option key={u.id} value={u.id}>{u.name || u.email}</option>)}
            </Select>
            <Button type="submit" size="sm" disabled={creating}>
              {creating ? <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" /> : "Add"}
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => setShowNewTask(false)}>
              Cancel
            </Button>
          </form>
        ) : (
          <Button size="sm" onClick={() => setShowNewTask(true)}>
            <Plus className="size-4" />
            Add task
          </Button>
        )}
      </div>

      {/* Kanban */}
      <KanbanBoard
        tasks={tasks}
        onTaskClick={setEditTask}
        onTasksChange={setTasks}
      />

      {/* Edit modal */}
      <TaskEditDialog
        open={!!editTask}
        onOpenChange={(open) => { if (!open) setEditTask(null); }}
        task={editTask}
        users={users}
        onSaved={reload}
      />
    </div>
  );
}
