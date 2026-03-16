"use client";

import Link from "next/link";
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
} from "recharts";
import {
  FolderKanban,
  TrendingUp,
  CheckCircle2,
  Clock,
  ListChecks,
  FileDown,
  FileSpreadsheet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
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
import type { ProjectsReport } from "@/lib/actions/reports";

const PIE_COLORS = ["#64748b", "#f59e0b", "#3b82f6", "#10b981"];
const statusBadge: Record<string, string> = {
  assigned: "bg-slate-500/15 text-slate-700",
  started: "bg-amber-500/15 text-amber-700",
  in_progress: "bg-blue-500/15 text-blue-700",
  completed: "bg-emerald-500/15 text-emerald-700",
};

function formatDate(d: Date | null): string {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("el-GR", { day: "numeric", month: "short", year: "numeric" });
}

type Props = { report: ProjectsReport };

export function ProjectsReportClient({ report }: Props) {
  const statusPieData = report.byStatus.filter((s) => s.count > 0).map((s) => ({
    name: s.status.replace("_", " "),
    value: s.count,
  }));

  const completionBarData = report.projects.map((p) => ({
    name: p.name.length > 22 ? p.name.slice(0, 22) + "…" : p.name,
    completion: p.completion,
    tasks: p.totalTasks,
  }));

  const taskBreakdownData = report.projects.map((p) => ({
    name: p.name.length > 15 ? p.name.slice(0, 15) + "…" : p.name,
    completed: p.completedTasks,
    inProgress: p.inProgressTasks,
    pending: p.pendingTasks,
  }));

  return (
    <div className="space-y-6">
      {/* Export buttons */}
      <div className="flex justify-end gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={async () => {
            const { exportToPdf } = await import("@/lib/export-utils");
            await exportToPdf(
              "Projects Report",
              `Total: ${report.totalProjects} | Avg Completion: ${report.avgCompletion}% | Generated: ${new Date().toLocaleDateString()}`,
              [
                {
                  title: "All Projects",
                  headers: ["Project", "Status", "Completion", "Customer", "Assigned To", "Tasks (Done/Total)", "Items", "Files", "Start", "End"],
                  rows: report.projects.map((p) => [
                    p.name,
                    p.status.replace("_", " "),
                    `${p.completion}%`,
                    p.customerName || "—",
                    p.assignedToName || "—",
                    `${p.completedTasks}/${p.totalTasks}`,
                    p.totalItems,
                    p.totalFiles,
                    p.startDate ? new Date(p.startDate).toLocaleDateString() : "—",
                    p.endDate ? new Date(p.endDate).toLocaleDateString() : "—",
                  ]),
                },
              ],
              "projects-report"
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
            const sheets = [
              {
                name: "All Projects",
                headers: ["Project", "Status", "Completion %", "Customer", "Assigned To", "Total Tasks", "Completed", "In Progress", "Pending", "Items", "Files", "Start Date", "End Date"],
                rows: report.projects.map((p) => [
                  p.name,
                  p.status.replace("_", " "),
                  p.completion,
                  p.customerName || "—",
                  p.assignedToName || "—",
                  p.totalTasks,
                  p.completedTasks,
                  p.inProgressTasks,
                  p.pendingTasks,
                  p.totalItems,
                  p.totalFiles,
                  p.startDate ? new Date(p.startDate).toLocaleDateString() : "—",
                  p.endDate ? new Date(p.endDate).toLocaleDateString() : "—",
                ]),
              },
              ...report.projects.map((p) => ({
                name: p.name.length > 28 ? p.name.slice(0, 28) + "…" : p.name,
                headers: ["Field", "Value"],
                rows: [
                  ["Project", p.name],
                  ["Status", p.status.replace("_", " ")],
                  ["Completion", `${p.completion}%`],
                  ["Customer", p.customerName || "—"],
                  ["Assigned To", p.assignedToName || "—"],
                  ["Total Tasks", p.totalTasks],
                  ["Completed Tasks", p.completedTasks],
                  ["In Progress Tasks", p.inProgressTasks],
                  ["Pending Tasks", p.pendingTasks],
                  ["Items", p.totalItems],
                  ["Files", p.totalFiles],
                  ["Start Date", p.startDate ? new Date(p.startDate).toLocaleDateString() : "—"],
                  ["End Date", p.endDate ? new Date(p.endDate).toLocaleDateString() : "—"],
                ] as (string | number)[][],
              })),
            ];
            exportToExcel(sheets, "projects-report");
          }}
        >
          <FileSpreadsheet className="size-4" />
          Excel
        </Button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card className="bg-[hsl(211,36%,25%)] text-white border-0">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <FolderKanban className="size-5 opacity-70" />
              <span className="text-2xl font-bold tabular-nums">{report.totalProjects}</span>
            </div>
            <p className="mt-1 text-xs opacity-70">Total Projects</p>
          </CardContent>
        </Card>
        <Card className="bg-emerald-700 text-white border-0">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <TrendingUp className="size-5 opacity-70" />
              <span className="text-2xl font-bold tabular-nums">{report.avgCompletion}%</span>
            </div>
            <p className="mt-1 text-xs opacity-70">Avg Completion</p>
          </CardContent>
        </Card>
        <Card className="bg-[hsl(211,36%,30%)] text-white border-0">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <ListChecks className="size-5 opacity-70" />
              <span className="text-2xl font-bold tabular-nums">
                {report.projects.reduce((s, p) => s + p.totalTasks, 0)}
              </span>
            </div>
            <p className="mt-1 text-xs opacity-70">Total Tasks</p>
          </CardContent>
        </Card>
        <Card className="bg-amber-600 text-white border-0">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <CheckCircle2 className="size-5 opacity-70" />
              <span className="text-2xl font-bold tabular-nums">
                {report.projects.reduce((s, p) => s + p.completedTasks, 0)}
              </span>
            </div>
            <p className="mt-1 text-xs opacity-70">Tasks Completed</p>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid gap-4 md:grid-cols-3">
        {/* Status pie */}
        <Card>
          <CardHeader className="pb-0">
            <CardTitle className="text-sm font-medium text-muted-foreground">By Status</CardTitle>
          </CardHeader>
          <CardContent className="flex items-center justify-center pb-4">
            <div className="relative">
              <ResponsiveContainer width={180} height={180}>
                <PieChart>
                  <Pie data={statusPieData} dataKey="value" cx="50%" cy="50%" innerRadius={55} outerRadius={80} paddingAngle={3} strokeWidth={0}>
                    {statusPieData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                  </Pie>
                  <Tooltip contentStyle={{ background: "hsl(211 36% 25%)", border: "none", borderRadius: 8, color: "#fff", fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-bold">{report.totalProjects}</span>
                <span className="text-[10px] text-muted-foreground">projects</span>
              </div>
            </div>
            <div className="ml-2 space-y-1.5">
              {statusPieData.map((s, i) => (
                <div key={s.name} className="flex items-center gap-2 text-xs">
                  <span className="size-2.5 rounded-full" style={{ backgroundColor: PIE_COLORS[i] }} />
                  <span className="capitalize text-muted-foreground">{s.name}</span>
                  <span className="font-semibold ml-auto tabular-nums">{s.value}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Completion bar */}
        <Card>
          <CardHeader className="pb-0">
            <CardTitle className="text-sm font-medium text-muted-foreground">Completion</CardTitle>
          </CardHeader>
          <CardContent className="pt-2">
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={completionBarData} layout="vertical" margin={{ left: 4, right: 12, top: 4, bottom: 4 }}>
                <XAxis type="number" domain={[0, 100]} hide />
                <YAxis type="category" dataKey="name" width={120} tick={{ fontSize: 10, fill: "hsl(218 12% 54%)" }} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ background: "hsl(211 36% 25%)", border: "none", borderRadius: 8, color: "#fff", fontSize: 12 }} formatter={(value) => [`${value}%`, "Completion"]} />
                <Bar dataKey="completion" fill="#10b981" radius={[0, 4, 4, 0]} barSize={14} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Task breakdown stacked bar */}
        <Card>
          <CardHeader className="pb-0">
            <CardTitle className="text-sm font-medium text-muted-foreground">Task Breakdown</CardTitle>
          </CardHeader>
          <CardContent className="pt-2">
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={taskBreakdownData} margin={{ left: 0, right: 8, top: 8, bottom: 0 }}>
                <XAxis dataKey="name" tick={{ fontSize: 9, fill: "hsl(218 12% 54%)" }} tickLine={false} axisLine={false} />
                <YAxis hide />
                <Tooltip contentStyle={{ background: "hsl(211 36% 25%)", border: "none", borderRadius: 8, color: "#fff", fontSize: 12 }} />
                <Bar dataKey="completed" stackId="a" fill="#10b981" name="Completed" />
                <Bar dataKey="inProgress" stackId="a" fill="#f59e0b" name="In Progress" />
                <Bar dataKey="pending" stackId="a" fill="#94a3b8" radius={[4, 4, 0, 0]} name="Pending" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Projects table */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium">All Projects</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="rounded-md border border-border overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Project</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Completion</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Assigned To</TableHead>
                  <TableHead>Tasks</TableHead>
                  <TableHead>Items</TableHead>
                  <TableHead>Files</TableHead>
                  <TableHead>Dates</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {report.projects.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell>
                      <Link href={`/dashboard/projects/${p.id}`} className="font-semibold text-foreground hover:text-primary hover:underline text-sm">
                        {p.name}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={`text-[9px] px-1.5 py-0 ${statusBadge[p.status] ?? ""}`}>
                        {p.status.replace("_", " ")}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-12 rounded-full bg-muted overflow-hidden">
                          <div className="h-full rounded-full bg-emerald-500" style={{ width: `${p.completion}%` }} />
                        </div>
                        <span className="text-xs tabular-nums text-muted-foreground">{p.completion}%</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">{p.customerName || "—"}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{p.assignedToName || "—"}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1 text-xs">
                        <span className="text-emerald-600 font-medium">{p.completedTasks}</span>
                        <span className="text-muted-foreground">/</span>
                        <span className="text-muted-foreground">{p.totalTasks}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground tabular-nums">{p.totalItems}</TableCell>
                    <TableCell className="text-sm text-muted-foreground tabular-nums">{p.totalFiles}</TableCell>
                    <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                      {formatDate(p.startDate)} → {formatDate(p.endDate)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
