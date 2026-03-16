import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { getUsers } from "@/lib/actions/users";
import { getDepartments } from "@/lib/actions/departments";
import { UsersManagementClient } from "@/components/users-management/users-management-client";

export default async function UsersManagementPage() {
  const session = await auth();
  if (!session?.user) redirect("/");

  const [users, departments] = await Promise.all([
    getUsers(),
    getDepartments(),
  ]);

  return (
    <div className="flex flex-1 flex-col gap-4">
      <div>
        <h1 className="text-lg font-semibold">Users management</h1>
        <p className="text-sm text-muted-foreground">
          Manage users and departments
        </p>
      </div>
      <UsersManagementClient
        initialUsers={users}
        initialDepartments={departments}
      />
    </div>
  );
}
