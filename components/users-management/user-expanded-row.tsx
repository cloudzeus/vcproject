"use client";

import { useState, useEffect } from "react";
import { Loader2, Circle, Clock, CheckCircle2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { UserListItem } from "@/lib/actions/users";
import type { KanbanTask } from "@/lib/actions/project-tasks";

const statusIcons = { pending: Circle, in_progress: Clock, completed: CheckCircle2 };
const statusColors = { pending: "text-slate-400", in_progress: "text-amber-500", completed: "text-emerald-500" };

type Props = {
  user: UserListItem;
};

export function UserExpandedRow({ user }: Props) {
  const [tasks, setTasks] = useState<KanbanTask[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    import("@/lib/actions/project-tasks").then(({ getUserTasks }) => {
      getUserTasks(user.id).then((t) => {
        setTasks(t);
        setLoading(false);
      });
    });
  }, [user.id]);

  const pending = tasks.filter((t) => t.status === "pending").length;
  const inProgress = tasks.filter((t) => t.status === "in_progress").length;
  const completed = tasks.filter((t) => t.status === "completed").length;

  return (
    <div className="space-y-3">
      <Tabs defaultValue="info">
        <TabsList>
          <TabsTrigger value="info">Info</TabsTrigger>
          <TabsTrigger value="tasks">Tasks ({tasks.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="info">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <p className="text-xs font-semibold uppercase text-muted-foreground">Contact</p>
              <dl className="mt-1 space-y-0.5 text-sm">
                <div><dt className="inline font-medium">Email: </dt><dd className="inline text-muted-foreground">{user.email || "—"}</dd></div>
                <div><dt className="inline font-medium">Phone: </dt><dd className="inline text-muted-foreground">{user.phone || "—"}</dd></div>
                <div><dt className="inline font-medium">Work: </dt><dd className="inline text-muted-foreground">{user.workPhone || "—"}</dd></div>
                <div><dt className="inline font-medium">Mobile: </dt><dd className="inline text-muted-foreground">{user.mobileNumber || "—"}</dd></div>
              </dl>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase text-muted-foreground">Address</p>
              <dl className="mt-1 space-y-0.5 text-sm">
                <div><dd className="text-muted-foreground">{user.address || "—"}</dd></div>
                <div><dd className="text-muted-foreground">{[user.zip, user.city, user.country].filter(Boolean).join(", ") || "—"}</dd></div>
              </dl>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase text-muted-foreground">Meta</p>
              <dl className="mt-1 space-y-0.5 text-sm">
                <div><dt className="inline font-medium">Department: </dt><dd className="inline text-muted-foreground">{user.departmentName || "—"}</dd></div>
                <div><dt className="inline font-medium">Role: </dt><dd className="inline text-muted-foreground">{user.role}</dd></div>
                <div><dt className="inline font-medium">Created: </dt><dd className="inline text-muted-foreground">{new Date(user.createdAt).toLocaleDateString()}</dd></div>
              </dl>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="tasks">
          {loading ? (
            <div className="flex items-center justify-center py-6">
              <Loader2 className="size-5 animate-spin text-muted-foreground" />
            </div>
          ) : tasks.length === 0 ? (
            <p className="py-4 text-center text-xs text-muted-foreground">No assigned tasks</p>
          ) : (
            <div className="space-y-3">
              <div className="flex gap-3 text-xs text-muted-foreground">
                <span className="flex items-center gap-1"><span className="size-2 rounded-full bg-slate-400" />{pending} pending</span>
                <span className="flex items-center gap-1"><span className="size-2 rounded-full bg-amber-500" />{inProgress} in progress</span>
                <span className="flex items-center gap-1"><span className="size-2 rounded-full bg-emerald-500" />{completed} completed</span>
              </div>
              <div className="rounded-md border border-border max-h-[300px] overflow-y-auto divide-y divide-border">
                {tasks.map((task) => {
                  const Icon = statusIcons[task.status as keyof typeof statusIcons] ?? Circle;
                  const color = statusColors[task.status as keyof typeof statusColors] ?? "";
                  return (
                    <div key={task.id} className="flex items-center gap-2 px-3 py-2">
                      <Icon className={`size-4 shrink-0 ${color}`} />
                      <span className={`flex-1 text-xs ${task.status === "completed" ? "line-through text-muted-foreground" : "font-medium"}`}>
                        {task.title}
                      </span>
                      <Badge variant="outline" className="text-[9px] px-1.5 py-0 border-emerald-500/30 text-emerald-600">
                        {task.projectName}
                      </Badge>
                      <span className="text-[10px] text-muted-foreground capitalize">{task.status.replace("_", " ")}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
