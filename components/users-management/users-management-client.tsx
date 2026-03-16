"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { UserListItem } from "@/lib/actions/users";
import type { DepartmentListItem } from "@/lib/actions/departments";
import { UsersTab } from "./users-tab";
import { DepartmentsTab } from "./departments-tab";

type Props = {
  initialUsers: UserListItem[];
  initialDepartments: DepartmentListItem[];
};

export function UsersManagementClient({
  initialUsers,
  initialDepartments,
}: Props) {
  const [users, setUsers] = useState(initialUsers);
  const [departments, setDepartments] = useState(initialDepartments);
  const [tab, setTab] = useState("users");

  useEffect(() => {
    setUsers(initialUsers);
    setDepartments(initialDepartments);
  }, [initialUsers, initialDepartments]);

  return (
    <Card className="border-border shadow-sm">
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Users &amp; Departments</CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="mb-4">
            <TabsTrigger value="users">Users</TabsTrigger>
            <TabsTrigger value="departments">Departments</TabsTrigger>
          </TabsList>
          <TabsContent value="users">
            <UsersTab
              users={users}
              departments={departments}
              onUsersChange={setUsers}
            />
          </TabsContent>
          <TabsContent value="departments">
            <DepartmentsTab
              departments={departments}
              users={users}
              onDepartmentsChange={setDepartments}
            />
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
