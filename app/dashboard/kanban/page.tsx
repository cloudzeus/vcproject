import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { getAllTasks } from "@/lib/actions/project-tasks";
import { getUsers } from "@/lib/actions/users";
import { GlobalKanbanClient } from "@/components/projects/global-kanban-client";

export const dynamic = "force-dynamic";

export default async function KanbanPage() {
  const session = await auth();
  if (!session?.user) redirect("/");

  const [tasks, users] = await Promise.all([getAllTasks(), getUsers()]);

  return (
    <div className="flex flex-1 flex-col gap-4">
      <div>
        <h1 className="text-lg font-semibold">Kanban Board</h1>
        <p className="text-sm text-muted-foreground">
          All tasks across all projects
        </p>
      </div>
      <GlobalKanbanClient initialTasks={tasks} users={users} />
    </div>
  );
}
