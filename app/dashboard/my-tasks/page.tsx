import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { getUserTasks } from "@/lib/actions/project-tasks";
import { getUsers } from "@/lib/actions/users";
import { MyTasksClient } from "@/components/my-tasks/my-tasks-client";

export const dynamic = "force-dynamic";

export default async function MyTasksPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/");

  const [tasks, users] = await Promise.all([
    getUserTasks(session.user.id),
    getUsers(),
  ]);

  return (
    <div className="flex flex-1 flex-col gap-4">
      <div>
        <h1 className="text-lg font-semibold">My Tasks</h1>
        <p className="text-sm text-muted-foreground">
          Tasks assigned to you across all projects
        </p>
      </div>
      <MyTasksClient initialTasks={tasks} users={users} />
    </div>
  );
}
