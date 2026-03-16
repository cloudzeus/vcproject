"use client";

import { useState, useCallback } from "react";
import {
  DndContext,
  DragOverlay,
  closestCorners,
  PointerSensor,
  useSensor,
  useSensors,
  type DragStartEvent,
  type DragEndEvent,
  type DragOverEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useDroppable } from "@dnd-kit/core";
import {
  Clock,
  Circle,
  CheckCircle2,
  Paperclip,
  Calendar,
  User,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { KanbanTask } from "@/lib/actions/project-tasks";
import { updateTaskStatus } from "@/lib/actions/project-tasks";

const COLUMNS = [
  { id: "pending", label: "Pending", icon: Circle, bg: "bg-[hsl(214,20%,18%)]", border: "border-[hsl(214,20%,28%)]", text: "text-slate-300" },
  { id: "in_progress", label: "In Progress", icon: Clock, bg: "bg-[hsl(30,15%,18%)]", border: "border-amber-800/50", text: "text-amber-300" },
  { id: "completed", label: "Completed", icon: CheckCircle2, bg: "bg-[hsl(160,15%,16%)]", border: "border-emerald-800/50", text: "text-emerald-300" },
] as const;

type Props = {
  tasks: KanbanTask[];
  onTaskClick: (task: KanbanTask) => void;
  onTasksChange: (tasks: KanbanTask[]) => void;
  showProject?: boolean;
};

function TaskCard({
  task,
  showProject,
  onClick,
}: {
  task: KanbanTask;
  showProject?: boolean;
  onClick: () => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: task.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={onClick}
      className="cursor-pointer rounded-lg border border-white/10 bg-white/5 p-3 shadow-sm backdrop-blur transition-all hover:bg-white/10 hover:shadow-md active:shadow-lg"
    >
      <p className="text-sm font-medium text-white/90 leading-snug">
        {task.title}
      </p>
      {task.description && (
        <p className="mt-1 text-xs text-white/40 line-clamp-2">
          {task.description}
        </p>
      )}
      <div className="mt-2 flex flex-wrap items-center gap-2">
        {showProject && task.projectName && (
          <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-emerald-500/40 bg-emerald-500/10 text-emerald-400 font-semibold">
            {task.projectName}
          </Badge>
        )}
        {task.assignedToName && (
          <span className="inline-flex items-center gap-1 text-[10px] text-white/40">
            <User className="size-2.5" />
            {task.assignedToName}
          </span>
        )}
        {task.endedAt && (
          <span className="inline-flex items-center gap-1 text-[10px] text-white/40">
            <Calendar className="size-2.5" />
            {new Date(task.endedAt).toLocaleDateString()}
          </span>
        )}
        {task.fileCount > 0 && (
          <span className="inline-flex items-center gap-1 text-[10px] text-white/40">
            <Paperclip className="size-2.5" />
            {task.fileCount}
          </span>
        )}
      </div>
    </div>
  );
}

function TaskCardOverlay({ task, showProject }: { task: KanbanTask; showProject?: boolean }) {
  return (
    <div className="w-[280px] cursor-grabbing rounded-lg border border-emerald-500/40 bg-[hsl(214,20%,22%)] p-3 shadow-xl ring-2 ring-emerald-500/20">
      <p className="text-sm font-medium text-white">{task.title}</p>
      {showProject && task.projectName && (
        <Badge variant="outline" className="mt-1 text-[10px] px-1.5 py-0 border-emerald-500/40 text-emerald-400">{task.projectName}</Badge>
      )}
    </div>
  );
}

function KanbanColumn({
  column,
  tasks,
  showProject,
  onTaskClick,
}: {
  column: (typeof COLUMNS)[number];
  tasks: KanbanTask[];
  showProject?: boolean;
  onTaskClick: (task: KanbanTask) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: column.id });
  const Icon = column.icon;

  return (
    <div
      ref={setNodeRef}
      className={`flex flex-col rounded-xl border ${column.border} ${column.bg} min-h-[400px] transition-colors ${isOver ? "ring-2 ring-emerald-500/30" : ""}`}
    >
      <div className={`flex items-center gap-2 border-b px-4 py-3 ${column.border}`}>
        <Icon className={`size-4 ${column.text}`} />
        <h3 className={`text-sm font-semibold ${column.text}`}>{column.label}</h3>
        <Badge className="ml-auto text-[10px] px-1.5 py-0 bg-white/10 text-white/60 border-0">
          {tasks.length}
        </Badge>
      </div>
      <div className="flex-1 space-y-2 p-3">
        <SortableContext items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
          {tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              showProject={showProject}
              onClick={() => onTaskClick(task)}
            />
          ))}
        </SortableContext>
        {tasks.length === 0 && (
          <div className="flex items-center justify-center py-8 text-xs text-white/20">
            Drop tasks here
          </div>
        )}
      </div>
    </div>
  );
}

export function KanbanBoard({ tasks, onTaskClick, onTasksChange, showProject }: Props) {
  const [activeTask, setActiveTask] = useState<KanbanTask | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } })
  );

  const getColumnTasks = useCallback(
    (status: string) => tasks.filter((t) => t.status === status),
    [tasks]
  );

  function handleDragStart(event: DragStartEvent) {
    const task = tasks.find((t) => t.id === event.active.id);
    setActiveTask(task ?? null);
  }

  function handleDragOver(event: DragOverEvent) {
    const { active, over } = event;
    if (!over) return;

    const activeId = active.id as string;
    const overId = over.id as string;

    const columnIds = COLUMNS.map((c) => c.id);
    const targetColumn = columnIds.includes(overId as typeof columnIds[number])
      ? overId
      : tasks.find((t) => t.id === overId)?.status;

    if (!targetColumn) return;

    const activeTask = tasks.find((t) => t.id === activeId);
    if (!activeTask || activeTask.status === targetColumn) return;

    onTasksChange(
      tasks.map((t) => (t.id === activeId ? { ...t, status: targetColumn } : t))
    );
  }

  async function handleDragEnd(event: DragEndEvent) {
    setActiveTask(null);
    const { active, over } = event;
    if (!over) return;

    const activeId = active.id as string;
    const overId = over.id as string;

    const columnIds = COLUMNS.map((c) => c.id);
    const targetColumn = columnIds.includes(overId as typeof columnIds[number])
      ? overId
      : tasks.find((t) => t.id === overId)?.status;

    if (!targetColumn) return;

    const task = tasks.find((t) => t.id === activeId);
    if (!task) return;

    if (task.status !== targetColumn) {
      await updateTaskStatus(activeId, targetColumn);
      onTasksChange(
        tasks.map((t) => (t.id === activeId ? { ...t, status: targetColumn } : t))
      );
    }
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {COLUMNS.map((col) => (
          <KanbanColumn
            key={col.id}
            column={col}
            tasks={getColumnTasks(col.id)}
            showProject={showProject}
            onTaskClick={onTaskClick}
          />
        ))}
      </div>
      <DragOverlay>
        {activeTask && <TaskCardOverlay task={activeTask} showProject={showProject} />}
      </DragOverlay>
    </DndContext>
  );
}
