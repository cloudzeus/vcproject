"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import type { KanbanTask } from "@/lib/actions/project-tasks";
import type { UserListItem } from "@/lib/actions/users";
import { getAllTasks } from "@/lib/actions/project-tasks";
import { KanbanBoard } from "./kanban-board";
import { TaskEditDialog } from "./task-edit-dialog";

type Props = {
  initialTasks: KanbanTask[];
  users: UserListItem[];
};

export function GlobalKanbanClient({ initialTasks, users }: Props) {
  const router = useRouter();
  const [tasks, setTasks] = useState(initialTasks);
  const [editTask, setEditTask] = useState<KanbanTask | null>(null);

  const reload = useCallback(async () => {
    const updated = await getAllTasks();
    setTasks(updated);
    router.refresh();
  }, [router]);

  return (
    <>
      <KanbanBoard
        tasks={tasks}
        onTaskClick={setEditTask}
        onTasksChange={setTasks}
        showProject
      />
      <TaskEditDialog
        open={!!editTask}
        onOpenChange={(open) => { if (!open) setEditTask(null); }}
        task={editTask}
        users={users}
        onSaved={reload}
      />
    </>
  );
}
