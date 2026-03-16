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
  GripVertical,
  Circle,
  Clock,
  CheckCircle2,
  Trash2,
  Download,
  File as FileIcon,
  FileText,
  FileImage,
  FileArchive,
  Package,
  ShoppingCart,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { ProjectListItem } from "@/lib/actions/projects";
import type { KanbanTask } from "@/lib/actions/project-tasks";
import type { ProjectFileItem } from "@/lib/actions/projects";
import type { ProjectItemDetail } from "@/lib/actions/projects";
import {
  getProjectTasksFlat,
  reorderTasks,
  updateTaskStatus,
} from "@/lib/actions/project-tasks";
import {
  getProjectFiles,
  deleteProjectFile,
  getProjectItems,
} from "@/lib/actions/projects";

const statusIcons = { pending: Circle, in_progress: Clock, completed: CheckCircle2 };
const statusColors = { pending: "text-slate-400", in_progress: "text-amber-500", completed: "text-emerald-500" };

function SortableTask({
  task,
  onStatusCycle,
}: {
  task: KanbanTask;
  onStatusCycle: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: task.id });
  const style = { transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.5 : 1 };
  const Icon = statusIcons[task.status as keyof typeof statusIcons] ?? Circle;
  const color = statusColors[task.status as keyof typeof statusColors] ?? "";

  return (
    <div ref={setNodeRef} style={style} className="flex items-center gap-2 border-b border-border px-2 py-1.5 last:border-b-0">
      <button type="button" className="flex size-6 cursor-grab items-center justify-center rounded text-muted-foreground hover:bg-muted active:cursor-grabbing" {...attributes} {...listeners}>
        <GripVertical className="size-3" />
      </button>
      <button type="button" className={`flex size-5 items-center justify-center ${color}`} onClick={onStatusCycle}>
        <Icon className="size-3.5" />
      </button>
      <span className={`flex-1 text-xs ${task.status === "completed" ? "line-through text-muted-foreground" : ""}`}>{task.title}</span>
      {task.assignedToName && <span className="text-[10px] text-muted-foreground">{task.assignedToName}</span>}
    </div>
  );
}

function FileTypeIcon({ mime }: { mime: string | null }) {
  if (mime?.startsWith("image/")) return <FileImage className="size-3.5 text-blue-500" />;
  if (mime?.includes("pdf")) return <FileText className="size-3.5 text-red-500" />;
  if (mime?.includes("zip") || mime?.includes("archive")) return <FileArchive className="size-3.5 text-amber-500" />;
  return <FileIcon className="size-3.5 text-muted-foreground" />;
}

type Props = {
  project: ProjectListItem;
};

export function ProjectExpandedRow({ project }: Props) {
  const [tasks, setTasks] = useState<KanbanTask[]>([]);
  const [files, setFiles] = useState<ProjectFileItem[]>([]);
  const [items, setItems] = useState<ProjectItemDetail[]>([]);
  const [loadingTasks, setLoadingTasks] = useState(true);
  const [loadingFiles, setLoadingFiles] = useState(true);
  const [loadingItems, setLoadingItems] = useState(true);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  useEffect(() => {
    getProjectTasksFlat(project.id).then((t) => { setTasks(t); setLoadingTasks(false); });
    getProjectFiles(project.id).then((f) => { setFiles(f); setLoadingFiles(false); });
    getProjectItems(project.id).then((i) => { setItems(i); setLoadingItems(false); });
  }, [project.id]);

  const handleDragEnd = useCallback(async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIdx = tasks.findIndex((t) => t.id === active.id);
    const newIdx = tasks.findIndex((t) => t.id === over.id);
    const reordered = arrayMove(tasks, oldIdx, newIdx);
    setTasks(reordered);
    await reorderTasks(reordered.map((t) => t.id));
  }, [tasks]);

  async function cycleStatus(taskId: string) {
    const order = ["pending", "in_progress", "completed"];
    const task = tasks.find((t) => t.id === taskId);
    if (!task) return;
    const next = order[(order.indexOf(task.status) + 1) % order.length];
    setTasks((prev) => prev.map((t) => t.id === taskId ? { ...t, status: next } : t));
    await updateTaskStatus(taskId, next);
  }

  async function handleDeleteFile(id: string) {
    await deleteProjectFile(id);
    setFiles((prev) => prev.filter((f) => f.id !== id));
  }

  return (
    <div className="space-y-3">
      {/* Project info row */}
      <div className="grid gap-3 sm:grid-cols-3 text-sm">
        <div>
          <dt className="text-xs font-semibold uppercase text-muted-foreground">Customer</dt>
          <dd className="text-muted-foreground">{project.customerName || "—"}</dd>
        </div>
        <div>
          <dt className="text-xs font-semibold uppercase text-muted-foreground">People</dt>
          <dd className="text-muted-foreground">{project.assignedToName || "—"} → {project.assigneeName || "—"}</dd>
        </div>
        <div>
          <dt className="text-xs font-semibold uppercase text-muted-foreground">Description</dt>
          <dd className="text-muted-foreground line-clamp-2">{project.description || "—"}</dd>
        </div>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="tasks">
        <TabsList>
          <TabsTrigger value="tasks">Tasks ({tasks.length})</TabsTrigger>
          <TabsTrigger value="files">Files ({files.length})</TabsTrigger>
          <TabsTrigger value="items">Items ({items.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="tasks">
          {loadingTasks ? (
            <div className="flex items-center justify-center py-6"><Loader2 className="size-5 animate-spin text-muted-foreground" /></div>
          ) : tasks.length === 0 ? (
            <p className="py-4 text-center text-xs text-muted-foreground">No tasks</p>
          ) : (
            <div className="rounded-md border border-border max-h-[300px] overflow-y-auto">
              <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                <SortableContext items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
                  {tasks.map((task) => (
                    <SortableTask key={task.id} task={task} onStatusCycle={() => cycleStatus(task.id)} />
                  ))}
                </SortableContext>
              </DndContext>
            </div>
          )}
        </TabsContent>

        <TabsContent value="files">
          {loadingFiles ? (
            <div className="flex items-center justify-center py-6"><Loader2 className="size-5 animate-spin text-muted-foreground" /></div>
          ) : files.length === 0 ? (
            <p className="py-4 text-center text-xs text-muted-foreground">No files</p>
          ) : (
            <div className="rounded-md border border-border divide-y divide-border max-h-[300px] overflow-y-auto">
              {files.map((f) => (
                <div key={f.id} className="flex items-center gap-2 px-3 py-2 text-xs">
                  <FileTypeIcon mime={f.mimeType} />
                  <span className="flex-1 truncate font-medium">{f.name}</span>
                  <span className="text-muted-foreground tabular-nums">{(f.size / 1024).toFixed(0)}KB</span>
                  <a href={f.url} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-foreground"><Download className="size-3.5" /></a>
                  <button type="button" onClick={() => handleDeleteFile(f.id)} className="text-destructive hover:text-destructive/80"><Trash2 className="size-3.5" /></button>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="items">
          {loadingItems ? (
            <div className="flex items-center justify-center py-6"><Loader2 className="size-5 animate-spin text-muted-foreground" /></div>
          ) : items.length === 0 ? (
            <p className="py-4 text-center text-xs text-muted-foreground">No items</p>
          ) : (
            <div className="rounded-md border border-border divide-y divide-border max-h-[300px] overflow-y-auto">
              {items.map((item) => (
                <div key={item.id} className="flex items-center gap-2 px-3 py-2 text-xs">
                  {item.isService ? (
                    <Badge variant="secondary" className="gap-0.5 text-[9px] px-1 py-0"><ShoppingCart className="size-2.5" />Service</Badge>
                  ) : (
                    <Badge variant="default" className="gap-0.5 text-[9px] px-1 py-0"><Package className="size-2.5" />Product</Badge>
                  )}
                  <span className="flex-1 font-medium">{item.productName}</span>
                  <span className="text-muted-foreground">{item.productCode || ""}</span>
                  <span className="tabular-nums text-muted-foreground">x{item.quantity}</span>
                  {item.note && <span className="max-w-[100px] truncate text-muted-foreground">{item.note}</span>}
                </div>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
