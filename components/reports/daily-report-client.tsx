"use client";

import { useRouter } from "next/navigation";
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import {
  CheckCircle2,
  Clock,
  Circle,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  FileDown,
  FileSpreadsheet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { DailyTasksReport } from "@/lib/actions/reports";

const PIE_COLORS = ["#94a3b8", "#f59e0b", "#10b981"];
const BAR_COLORS = { completed: "#10b981", inProgress: "#f59e0b", pending: "#94a3b8" };

const statusIcons = { pending: Circle, in_progress: Clock, completed: CheckCircle2 };
const statusColors = { pending: "text-slate-400", in_progress: "text-amber-500", completed: "text-emerald-500" };
const statusBadge: Record<string, string> = {
  pending: "bg-slate-500/15 text-slate-600",
  in_progress: "bg-amber-500/15 text-amber-700",
  completed: "bg-emerald-500/15 text-emerald-700",
};

type Props = { report: DailyTasksReport };

function shiftDate(dateStr: string, days: number): string {
  const d = new Date(dateStr);
  d.setDate(d.getDate() + days);
  return d.toISOString().split("T")[0];
}

export function DailyReportClient({ report }: Props) {
  const router = useRouter();

  function navigateDate(date: string) {
    router.push(`/dashboard/reports/daily?date=${date}`);
  }

  const pieData = [
    { name: "Pending", value: report.pendingTasks },
    { name: "In Progress", value: report.inProgressTasks },
    { name: "Completed", value: report.completedTasks },
  ].filter((d) => d.value > 0);

  const userBarData = report.byUser.map((u) => ({
    name: u.userName.length > 15 ? u.userName.slice(0, 15) + "…" : u.userName,
    completed: u.completed,
    inProgress: u.inProgress,
    pending: u.pending,
  }));

  const isToday = report.date === new Date().toISOString().split("T")[0];

  return (
    <div className="space-y-6">
      {/* Date nav + export */}
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="outline" size="icon-sm" onClick={() => navigateDate(shiftDate(report.date, -1))}>
          <ChevronLeft className="size-4" />
        </Button>
        <div className="flex items-center gap-2">
          <CalendarDays className="size-4 text-muted-foreground" />
          <Input
            type="date"
            value={report.date}
            onChange={(e) => navigateDate(e.target.value)}
            className="w-[160px]"
          />
        </div>
        <Button variant="outline" size="icon-sm" onClick={() => navigateDate(shiftDate(report.date, 1))} disabled={isToday}>
          <ChevronRight className="size-4" />
        </Button>
        {!isToday && (
          <Button variant="outline" size="sm" onClick={() => navigateDate(new Date().toISOString().split("T")[0])}>
            Today
          </Button>
        )}
        <div className="ml-auto flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={async () => {
              const { exportToPdf } = await import("@/lib/export-utils");
              await exportToPdf(
                `Daily Tasks Report — ${report.date}`,
                `Total: ${report.totalTasks} | Completed: ${report.completedTasks} | In Progress: ${report.inProgressTasks} | Pending: ${report.pendingTasks}`,
                [
                  {
                    title: "Summary by Team Member",
                    headers: ["Name", "Total", "Completed", "In Progress", "Pending"],
                    rows: report.byUser.map((u) => [u.userName, u.total, u.completed, u.inProgress, u.pending]),
                  },
                  {
                    title: "Task Details",
                    headers: ["Status", "Task", "Project", "Assigned To", "Updated"],
                    rows: report.tasks.map((t) => [
                      t.status.replace("_", " "),
                      t.title,
                      t.projectName,
                      t.assignedToName || "—",
                      new Date(t.updatedAt).toLocaleTimeString("el-GR", { hour: "2-digit", minute: "2-digit" }),
                    ]),
                  },
                ],
                `daily-report-${report.date}`
              );
            }}
          >
            <FileDown className="size-4" />
            PDF
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={async () => {
              const { exportToExcel } = await import("@/lib/export-utils");
              exportToExcel(
                [
                  {
                    name: "Summary",
                    headers: ["Name", "Total", "Completed", "In Progress", "Pending"],
                    rows: report.byUser.map((u) => [u.userName, u.total, u.completed, u.inProgress, u.pending]),
                  },
                  {
                    name: "Tasks",
                    headers: ["Status", "Task", "Project", "Assigned To", "Updated"],
                    rows: report.tasks.map((t) => [
                      t.status.replace("_", " "),
                      t.title,
                      t.projectName,
                      t.assignedToName || "—",
                      new Date(t.updatedAt).toLocaleTimeString("el-GR", { hour: "2-digit", minute: "2-digit" }),
                    ]),
                  },
                ],
                `daily-report-${report.date}`
              );
            }}
          >
            <FileSpreadsheet className="size-4" />
            Excel
          </Button>
        </div>
      </div>

      {/* KPI row */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card className="bg-[hsl(211,36%,25%)] text-white border-0">
          <CardContent className="p-4">
            <span className="text-2xl font-bold tabular-nums">{report.totalTasks}</span>
            <p className="text-xs opacity-70">Total Activity</p>
          </CardContent>
        </Card>
        <Card className="bg-emerald-700 text-white border-0">
          <CardContent className="p-4">
            <span className="text-2xl font-bold tabular-nums">{report.completedTasks}</span>
            <p className="text-xs opacity-70">Completed</p>
          </CardContent>
        </Card>
        <Card className="bg-amber-600 text-white border-0">
          <CardContent className="p-4">
            <span className="text-2xl font-bold tabular-nums">{report.inProgressTasks}</span>
            <p className="text-xs opacity-70">In Progress</p>
          </CardContent>
        </Card>
        <Card className="bg-[hsl(211,36%,30%)] text-white border-0">
          <CardContent className="p-4">
            <span className="text-2xl font-bold tabular-nums">{report.pendingTasks}</span>
            <p className="text-xs opacity-70">Pending</p>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="pb-0">
            <CardTitle className="text-sm font-medium text-muted-foreground">Task Status Distribution</CardTitle>
          </CardHeader>
          <CardContent className="flex items-center justify-center">
            {pieData.length === 0 ? (
              <p className="py-8 text-sm text-muted-foreground">No data for this day</p>
            ) : (
              <div className="relative">
                <ResponsiveContainer width={200} height={200}>
                  <PieChart>
                    <Pie data={pieData} dataKey="value" cx="50%" cy="50%" innerRadius={60} outerRadius={85} paddingAngle={3} strokeWidth={0}>
                      {pieData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                    </Pie>
                    <Tooltip contentStyle={{ background: "hsl(211 36% 25%)", border: "none", borderRadius: 8, color: "#fff", fontSize: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl font-bold">{report.totalTasks}</span>
                  <span className="text-[10px] text-muted-foreground">tasks</span>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-0">
            <CardTitle className="text-sm font-medium text-muted-foreground">Tasks by Team Member</CardTitle>
          </CardHeader>
          <CardContent className="pt-2">
            {userBarData.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">No data</p>
            ) : (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={userBarData} margin={{ left: 0, right: 8, top: 8, bottom: 0 }}>
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: "hsl(218 12% 54%)" }} tickLine={false} axisLine={false} />
                  <YAxis hide />
                  <Tooltip contentStyle={{ background: "hsl(211 36% 25%)", border: "none", borderRadius: 8, color: "#fff", fontSize: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 10 }} />
                  <Bar dataKey="completed" stackId="a" fill={BAR_COLORS.completed} radius={[0, 0, 0, 0]} name="Completed" />
                  <Bar dataKey="inProgress" stackId="a" fill={BAR_COLORS.inProgress} radius={[0, 0, 0, 0]} name="In Progress" />
                  <Bar dataKey="pending" stackId="a" fill={BAR_COLORS.pending} radius={[4, 4, 0, 0]} name="Pending" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Tasks table */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium">Task Details</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="rounded-md border border-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Status</TableHead>
                  <TableHead>Task</TableHead>
                  <TableHead>Project</TableHead>
                  <TableHead>Assigned To</TableHead>
                  <TableHead>Updated</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {report.tasks.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="h-20 text-center text-muted-foreground">
                      No task activity on this day
                    </TableCell>
                  </TableRow>
                ) : (
                  report.tasks.map((t) => {
                    const Icon = statusIcons[t.status as keyof typeof statusIcons] ?? Circle;
                    const color = statusColors[t.status as keyof typeof statusColors] ?? "";
                    return (
                      <TableRow key={t.id}>
                        <TableCell>
                          <Badge variant="outline" className={`text-[9px] px-1.5 py-0 ${statusBadge[t.status] ?? ""}`}>
                            <Icon className={`mr-1 size-3 ${color}`} />
                            {t.status.replace("_", " ")}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-medium text-sm">{t.title}</TableCell>
                        <TableCell className="text-sm text-muted-foreground">{t.projectName}</TableCell>
                        <TableCell className="text-sm text-muted-foreground">{t.assignedToName || "—"}</TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {new Date(t.updatedAt).toLocaleTimeString("el-GR", { hour: "2-digit", minute: "2-digit" })}
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
