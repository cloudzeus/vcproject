"use client";

import { useState, useEffect, useCallback } from "react";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  Loader2,
  Plus,
  Pencil,
  Trash2,
  GripVertical,
  ChevronRight,
  ChevronDown,
  CheckCircle2,
  Circle,
  Clock,
  Paperclip,
  Upload,
  Download,
  File as FileIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { ProjectListItem } from "@/lib/actions/projects";
import type { UserListItem } from "@/lib/actions/users";
import type {
  TaskItem,
  TaskFileItem,
} from "@/lib/actions/project-tasks";
import {
  getProjectTasks,
  createTask,
  updateTask,
  updateTaskStatus,
  deleteTask,
  reorderTasks,
  getTaskFiles,
  addTaskFiles,
  deleteTaskFile,
} from "@/lib/actions/project-tasks";

const TASK_STATUSES = [
  { value: "pending", label: "Pending", icon: Circle, color: "text-muted-foreground" },
  { value: "in_progress", label: "In Progress", icon: Clock, color: "text-amber-500" },
  { value: "completed", label: "Completed", icon: CheckCircle2, color: "text-emerald-500" },
];

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  project: ProjectListItem;
  users: UserListItem[];
};

function SortableTaskRow({
  task,
  users,
  depth,
  onEdit,
  onAddSub,
  onDelete,
  onStatusChange,
  onViewFiles,
  expanded,
  onToggle,
}: {
  task: TaskItem;
  users: UserListItem[];
  depth: number;
  onEdit: () => void;
  onAddSub: () => void;
  onDelete: () => void;
  onStatusChange: (status: string) => void;
  onViewFiles: () => void;
  expanded: boolean;
  onToggle: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: task.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const statusInfo = TASK_STATUSES.find((s) => s.value === task.status) ?? TASK_STATUSES[0];
  const StatusIcon = statusInfo.icon;

  return (
    <div ref={setNodeRef} style={style} className="border-b border-border last:border-b-0">
      <div className="flex items-center gap-2 px-3 py-2 hover:bg-muted/50" style={{ paddingLeft: `${12 + depth * 24}px` }}>
        <button
          type="button"
          className="flex size-6 cursor-grab items-center justify-center rounded text-muted-foreground hover:bg-muted active:cursor-grabbing"
          {...attributes}
          {...listeners}
        >
          <GripVertical className="size-3.5" />
        </button>

        {task.children.length > 0 ? (
          <button type="button" onClick={onToggle} className="flex size-5 items-center justify-center rounded hover:bg-muted">
            {expanded ? <ChevronDown className="size-3.5" /> : <ChevronRight className="size-3.5" />}
          </button>
        ) : (
          <span className="size-5" />
        )}

        <button
          type="button"
          className={`flex size-5 items-center justify-center rounded-full ${statusInfo.color}`}
          onClick={() => {
            const idx = TASK_STATUSES.findIndex((s) => s.value === task.status);
            const next = TASK_STATUSES[(idx + 1) % TASK_STATUSES.length];
            onStatusChange(next.value);
          }}
          title={`Status: ${statusInfo.label}. Click to cycle.`}
        >
          <StatusIcon className="size-4" />
        </button>

        <span className={`flex-1 text-sm ${task.status === "completed" ? "line-through text-muted-foreground" : "font-medium"}`}>
          {task.title}
        </span>

        {task.assignedToName && (
          <Badge variant="outline" className="text-[10px] px-1.5 py-0">
            {task.assignedToName}
          </Badge>
        )}

        {task.fileCount > 0 && (
          <button type="button" onClick={onViewFiles} className="flex items-center gap-0.5 text-xs text-muted-foreground hover:text-foreground" title="Files">
            <Paperclip className="size-3" />
            {task.fileCount}
          </button>
        )}

        <div className="flex items-center gap-0.5">
          <button type="button" className="flex size-6 items-center justify-center rounded text-muted-foreground hover:bg-muted" onClick={onViewFiles} title="Files">
            <Paperclip className="size-3.5" />
          </button>
          <button type="button" className="flex size-6 items-center justify-center rounded text-muted-foreground hover:bg-muted" onClick={onAddSub} title="Add subtask">
            <Plus className="size-3.5" />
          </button>
          <button type="button" className="flex size-6 items-center justify-center rounded text-muted-foreground hover:bg-muted" onClick={onEdit} title="Edit">
            <Pencil className="size-3.5" />
          </button>
          <button type="button" className="flex size-6 items-center justify-center rounded text-destructive hover:bg-destructive/10" onClick={onDelete} title="Delete">
            <Trash2 className="size-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

export function ProjectTasksDialog({ open, onOpenChange, project, users }: Props) {
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());

  // Form state
  const [showForm, setShowForm] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);
  const [parentIdForNew, setParentIdForNew] = useState<string | null>(null);
  const [formTitle, setFormTitle] = useState("");
  const [formDesc, setFormDesc] = useState("");
  const [formStarted, setFormStarted] = useState("");
  const [formEnded, setFormEnded] = useState("");
  const [formAssigned, setFormAssigned] = useState("");
  const [formStatus, setFormStatus] = useState("pending");
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Files state
  const [filesTaskId, setFilesTaskId] = useState<string | null>(null);
  const [taskFiles, setTaskFiles] = useState<TaskFileItem[]>([]);
  const [filesLoading, setFilesLoading] = useState(false);
  const [uploading, setUploading] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  useEffect(() => {
    if (open) {
      setLoading(true);
      setShowForm(false);
      setEditingTask(null);
      setFilesTaskId(null);
      setError(null);
      getProjectTasks(project.id).then((t) => {
        setTasks(t);
        setLoading(false);
        setExpandedIds(new Set(t.map((x) => x.id)));
      });
    }
  }, [open, project.id]);

  async function reload() {
    const t = await getProjectTasks(project.id);
    setTasks(t);
  }

  function resetForm() {
    setShowForm(false);
    setEditingTask(null);
    setParentIdForNew(null);
    setFormTitle("");
    setFormDesc("");
    setFormStarted("");
    setFormEnded("");
    setFormAssigned("");
    setFormStatus("pending");
    setError(null);
  }

  function startEdit(task: TaskItem) {
    setEditingTask(task);
    setParentIdForNew(null);
    setFormTitle(task.title);
    setFormDesc(task.description ?? "");
    setFormStarted(task.startedAt ? new Date(task.startedAt).toISOString().slice(0, 16) : "");
    setFormEnded(task.endedAt ? new Date(task.endedAt).toISOString().slice(0, 16) : "");
    setFormAssigned(task.assignedToId ?? "");
    setFormStatus(task.status);
    setShowForm(true);
    setError(null);
  }

  function startAddSub(parentId: string) {
    resetForm();
    setParentIdForNew(parentId);
    setShowForm(true);
    setExpandedIds((prev) => new Set([...prev, parentId]));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setIsPending(true);
    setError(null);

    if (editingTask) {
      const res = await updateTask(editingTask.id, {
        title: formTitle,
        description: formDesc,
        startedAt: formStarted,
        endedAt: formEnded,
        assignedToId: formAssigned,
        status: formStatus,
      });
      if (!res.ok) { setError(res.error); setIsPending(false); return; }
    } else {
      const res = await createTask(project.id, {
        title: formTitle,
        description: formDesc,
        startedAt: formStarted,
        endedAt: formEnded,
        assignedToId: formAssigned,
        parentId: parentIdForNew ?? undefined,
      });
      if (!res.ok) { setError(res.error); setIsPending(false); return; }
    }
    await reload();
    resetForm();
    setIsPending(false);
  }

  async function handleStatusChange(taskId: string, status: string) {
    await updateTaskStatus(taskId, status);
    await reload();
  }

  async function handleDelete(taskId: string) {
    if (!confirm("Delete this task and all subtasks?")) return;
    await deleteTask(taskId);
    await reload();
  }

  const handleDragEnd = useCallback(
    async (event: DragEndEvent) => {
      const { active, over } = event;
      if (!over || active.id === over.id) return;
      const flatIds = flattenIds(tasks);
      const oldIndex = flatIds.indexOf(active.id as string);
      const newIndex = flatIds.indexOf(over.id as string);
      if (oldIndex === -1 || newIndex === -1) return;
      const reordered = arrayMove(flatIds, oldIndex, newIndex);
      await reorderTasks(reordered);
      await reload();
    },
    [tasks]
  );

  function flattenIds(items: TaskItem[]): string[] {
    const result: string[] = [];
    for (const item of items) {
      result.push(item.id);
      if (expandedIds.has(item.id)) result.push(...flattenIds(item.children));
    }
    return result;
  }

  function flattenTasks(items: TaskItem[], depth: number): { task: TaskItem; depth: number }[] {
    const result: { task: TaskItem; depth: number }[] = [];
    for (const item of items) {
      result.push({ task: item, depth });
      if (expandedIds.has(item.id)) result.push(...flattenTasks(item.children, depth + 1));
    }
    return result;
  }

  // Files panel
  async function openFiles(taskId: string) {
    setFilesTaskId(taskId);
    setFilesLoading(true);
    const f = await getTaskFiles(taskId);
    setTaskFiles(f);
    setFilesLoading(false);
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    if (!filesTaskId || !e.target.files?.length) return;
    setUploading(true);
    const uploadForm = new FormData();
    uploadForm.set("folder", `projects/${project.id}/tasks`);
    for (let i = 0; i < e.target.files.length; i++) uploadForm.append("files", e.target.files[i]);
    try {
      const res = await fetch("/api/upload-files", { method: "POST", body: uploadForm });
      if (res.ok) {
        const json = await res.json();
        if (json.files?.length) {
          await addTaskFiles(filesTaskId, json.files);
          const f = await getTaskFiles(filesTaskId);
          setTaskFiles(f);
          await reload();
        }
      }
    } catch {}
    setUploading(false);
    e.target.value = "";
  }

  async function handleFileDelete(fileId: string) {
    await deleteTaskFile(fileId);
    setTaskFiles((prev) => prev.filter((f) => f.id !== fileId));
    await reload();
  }

  const flat = flattenTasks(tasks, 0);
  const allIds = flat.map((f) => f.task.id);

  return (
    <Dialog open={open} onOpenChange={(o) => { onOpenChange(o); if (!o) setFilesTaskId(null); }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Tasks — {project.name}</DialogTitle>
          <DialogDescription>
            Manage tasks and subtasks. Drag to reorder. Click status icon to cycle.
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="size-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <div className="space-y-4">
            {/* Files panel */}
            {filesTaskId && (
              <div className="rounded-lg border border-border bg-muted/30 p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase text-muted-foreground">Task Files</p>
                  <div className="flex items-center gap-2">
                    <Label className="cursor-pointer">
                      <span className="inline-flex items-center gap-1 rounded bg-primary px-2 py-1 text-xs font-medium text-primary-foreground hover:opacity-90">
                        {uploading ? <Loader2 className="size-3 animate-spin" /> : <Upload className="size-3" />}
                        Upload
                      </span>
                      <input type="file" multiple className="sr-only" disabled={uploading} onChange={handleFileUpload} />
                    </Label>
                    <button type="button" className="text-xs text-muted-foreground hover:text-foreground" onClick={() => setFilesTaskId(null)}>Close</button>
                  </div>
                </div>
                {filesLoading ? (
                  <Loader2 className="size-4 animate-spin text-muted-foreground" />
                ) : taskFiles.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No files</p>
                ) : (
                  <div className="space-y-1">
                    {taskFiles.map((f) => (
                      <div key={f.id} className="flex items-center gap-2 text-xs">
                        <FileIcon className="size-3 text-muted-foreground" />
                        <a href={f.url} target="_blank" rel="noopener noreferrer" className="flex-1 truncate hover:underline">{f.name}</a>
                        <span className="text-muted-foreground">{(f.size / 1024).toFixed(0)}KB</span>
                        <a href={f.url} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-foreground"><Download className="size-3" /></a>
                        <button type="button" onClick={() => handleFileDelete(f.id)} className="text-destructive hover:text-destructive/80"><Trash2 className="size-3" /></button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Add/Edit form */}
            {showForm && (
              <form onSubmit={handleSubmit} className="rounded-lg border border-border bg-muted/30 p-3 space-y-3">
                <p className="text-xs font-semibold uppercase text-muted-foreground">
                  {editingTask ? "Edit Task" : parentIdForNew ? "New Subtask" : "New Task"}
                </p>
                {error && <p className="rounded bg-destructive/10 px-2 py-1 text-xs text-destructive">{error}</p>}
                <div className="grid gap-2">
                  <Input value={formTitle} onChange={(e) => setFormTitle(e.target.value)} placeholder="Task title" required />
                </div>
                <Textarea value={formDesc} onChange={(e) => setFormDesc(e.target.value)} placeholder="Description (optional)" rows={2} />
                <div className="grid grid-cols-2 gap-3">
                  <div className="grid gap-1">
                    <Label className="text-xs">Started</Label>
                    <Input type="datetime-local" value={formStarted} onChange={(e) => setFormStarted(e.target.value)} />
                  </div>
                  <div className="grid gap-1">
                    <Label className="text-xs">Ended</Label>
                    <Input type="datetime-local" value={formEnded} onChange={(e) => setFormEnded(e.target.value)} />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="grid gap-1">
                    <Label className="text-xs">Assigned To</Label>
                    <Select value={formAssigned} onValueChange={setFormAssigned}>
                      <option value="">Unassigned</option>
                      {users.map((u) => <option key={u.id} value={u.id}>{u.name || u.email}</option>)}
                    </Select>
                  </div>
                  {editingTask && (
                    <div className="grid gap-1">
                      <Label className="text-xs">Status</Label>
                      <Select value={formStatus} onValueChange={setFormStatus}>
                        {TASK_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                      </Select>
                    </div>
                  )}
                </div>
                <div className="flex gap-2 justify-end">
                  <Button type="button" variant="outline" size="sm" onClick={resetForm}>Cancel</Button>
                  <Button type="submit" size="sm" disabled={isPending}>
                    {isPending && <Loader2 className="size-3 animate-spin" />}
                    {editingTask ? "Save" : "Add"}
                  </Button>
                </div>
              </form>
            )}

            {!showForm && (
              <div className="flex justify-end">
                <Button size="sm" onClick={() => { resetForm(); setShowForm(true); }}>
                  <Plus className="size-4" /> Add task
                </Button>
              </div>
            )}

            {/* Task list */}
            <div className="rounded-md border border-border">
              {flat.length === 0 ? (
                <div className="py-8 text-center text-sm text-muted-foreground">No tasks yet.</div>
              ) : (
                <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                  <SortableContext items={allIds} strategy={verticalListSortingStrategy}>
                    {flat.map(({ task, depth }) => (
                      <SortableTaskRow
                        key={task.id}
                        task={task}
                        users={users}
                        depth={depth}
                        expanded={expandedIds.has(task.id)}
                        onToggle={() => {
                          setExpandedIds((prev) => {
                            const next = new Set(prev);
                            next.has(task.id) ? next.delete(task.id) : next.add(task.id);
                            return next;
                          });
                        }}
                        onEdit={() => startEdit(task)}
                        onAddSub={() => startAddSub(task.id)}
                        onDelete={() => handleDelete(task.id)}
                        onStatusChange={(s) => handleStatusChange(task.id, s)}
                        onViewFiles={() => openFiles(task.id)}
                      />
                    ))}
                  </SortableContext>
                </DndContext>
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
