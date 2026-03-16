"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Clock,
  Circle,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { KanbanTask } from "@/lib/actions/project-tasks";
import type { UserListItem } from "@/lib/actions/users";
import { KanbanBoard } from "@/components/projects/kanban-board";
import { TaskEditDialog } from "@/components/projects/task-edit-dialog";

type Props = {
  initialTasks: KanbanTask[];
  users: UserListItem[];
};

export function MyTasksClient({ initialTasks, users }: Props) {
  const router = useRouter();
  const [tasks, setTasks] = useState(initialTasks);
  const [editTask, setEditTask] = useState<KanbanTask | null>(null);
  const [tab, setTab] = useState("kanban");

  const reload = useCallback(async () => {
    router.refresh();
  }, [router]);

  const pending = tasks.filter((t) => t.status === "pending");
  const inProgress = tasks.filter((t) => t.status === "in_progress");
  const completed = tasks.filter((t) => t.status === "completed");

  return (
    <div className="space-y-4">
      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card className="bg-[hsl(211,36%,25%)] text-white border-0">
          <CardContent className="p-4">
            <span className="text-2xl font-bold tabular-nums">{tasks.length}</span>
            <p className="text-xs opacity-70">Total Tasks</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <Circle className="size-5 text-slate-400" />
            <div>
              <span className="text-xl font-bold tabular-nums">{pending.length}</span>
              <p className="text-xs text-muted-foreground">Pending</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <Clock className="size-5 text-amber-500" />
            <div>
              <span className="text-xl font-bold tabular-nums">{inProgress.length}</span>
              <p className="text-xs text-muted-foreground">In Progress</p>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-emerald-700 text-white border-0">
          <CardContent className="p-4">
            <span className="text-2xl font-bold tabular-nums">{completed.length}</span>
            <p className="text-xs opacity-70">Completed</p>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="kanban">Kanban</TabsTrigger>
          <TabsTrigger value="list">List</TabsTrigger>
        </TabsList>

        <TabsContent value="kanban">
          <KanbanBoard
            tasks={tasks}
            onTaskClick={setEditTask}
            onTasksChange={setTasks}
            showProject
          />
        </TabsContent>

        <TabsContent value="list">
          <div className="space-y-2">
            {tasks.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">No tasks assigned to you</p>
            ) : (
              <div className="rounded-md border border-border divide-y divide-border">
                {tasks.map((task) => {
                  const Icon = task.status === "completed" ? CheckCircle2 : task.status === "in_progress" ? Clock : Circle;
                  const color = task.status === "completed" ? "text-emerald-500" : task.status === "in_progress" ? "text-amber-500" : "text-slate-400";
                  return (
                    <button
                      key={task.id}
                      type="button"
                      onClick={() => setEditTask(task)}
                      className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/50"
                    >
                      <Icon className={`size-4 shrink-0 ${color}`} />
                      <div className="flex-1 min-w-0">
                        <p className={`text-sm font-medium truncate ${task.status === "completed" ? "line-through text-muted-foreground" : ""}`}>
                          {task.title}
                        </p>
                        {task.description && (
                          <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">{task.description}</p>
                        )}
                      </div>
                      <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-medium text-emerald-600 shrink-0">
                        {task.projectName}
                      </span>
                      <span className="text-[10px] text-muted-foreground capitalize shrink-0">{task.status.replace("_", " ")}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>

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
