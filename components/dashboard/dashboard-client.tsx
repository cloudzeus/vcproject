"use client";

import { useState, useEffect } from "react";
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
  RadialBarChart,
  RadialBar,
} from "recharts";
import {
  FolderKanban,
  CheckCircle2,
  Clock,
  Circle,
  Building2,
  Truck,
  Users,
  TrendingUp,
  ArrowRight,
  ListChecks,
  BriefcaseBusiness,
  Boxes,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { DashboardStats } from "@/lib/actions/dashboard";

type Props = {
  stats: DashboardStats;
  userName: string;
};

const statusColors: Record<string, string> = {
  assigned: "bg-slate-500/15 text-slate-700",
  started: "bg-amber-500/15 text-amber-700",
  in_progress: "bg-blue-500/15 text-blue-700",
  completed: "bg-emerald-500/15 text-emerald-700",
  pending: "bg-slate-500/15 text-slate-600",
};

const taskStatusIcons: Record<string, typeof Circle> = {
  pending: Circle,
  in_progress: Clock,
  completed: CheckCircle2,
};

const taskStatusColors: Record<string, string> = {
  pending: "text-slate-400",
  in_progress: "text-amber-500",
  completed: "text-emerald-500",
};

const PIE_COLORS = ["#64748b", "#f59e0b", "#3b82f6", "#10b981"];
const TASK_PIE_COLORS = ["#94a3b8", "#f59e0b", "#10b981"];

function formatDate(d: Date | null): string {
  if (!d) return "";
  return new Date(d).toLocaleDateString("el-GR", { day: "numeric", month: "short" });
}


function TimeAgo({ date }: { date: Date }) {
  const [text, setText] = useState("");
  useEffect(() => {
    function calc() {
      const diff = Date.now() - new Date(date).getTime();
      const mins = Math.floor(diff / 60000);
      if (mins < 1) return "just now";
      if (mins < 60) return `${mins}m ago`;
      const hours = Math.floor(mins / 60);
      if (hours < 24) return `${hours}h ago`;
      const days = Math.floor(hours / 24);
      return `${days}d ago`;
    }
    setText(calc());
    const interval = setInterval(() => setText(calc()), 60000);
    return () => clearInterval(interval);
  }, [date]);
  return <>{text}</>;
}

export function DashboardClient({ stats, userName }: Props) {
  const taskTotal = stats.totalTasks || 1;

  const taskPieData = stats.tasksByStatus.filter((t) => t.count > 0).map((t) => ({
    name: t.status.replace("_", " "),
    value: t.count,
  }));

  const projectPieData = stats.projectsByStatus.filter((p) => p.count > 0).map((p) => ({
    name: p.status.replace("_", " "),
    value: p.count,
  }));

  const projectBarData = stats.projectsSummary.map((p) => ({
    name: p.name.length > 25 ? p.name.slice(0, 25) + "…" : p.name,
    completion: p.completion,
  }));

  const radialData = [
    { name: "completion", value: stats.avgCompletion, fill: "#10b981" },
  ];

  const catalogBarData = [
    { name: "Products", value: stats.totalProducts, fill: "hsl(211, 36%, 38%)" },
    { name: "Services", value: stats.totalServices, fill: "#f59e0b" },
    { name: "Brands", value: stats.totalBrands, fill: "#10b981" },
  ];

  return (
    <div className="flex flex-1 flex-col gap-6">
      {/* Welcome */}
      <div>
        <h1 className="text-xl font-bold">Welcome back, {userName.split(" ")[0]}</h1>
        <p className="text-sm text-muted-foreground">
          Here&apos;s what&apos;s happening across your projects
        </p>
      </div>

      {/* Top KPI Row */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Card className="bg-[hsl(211,36%,25%)] text-white border-0">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <FolderKanban className="size-5 opacity-70" />
              <span className="text-2xl font-bold tabular-nums">{stats.totalProjects}</span>
            </div>
            <p className="mt-1 text-xs opacity-70">Projects</p>
          </CardContent>
        </Card>
        <Card className="bg-[hsl(211,36%,30%)] text-white border-0">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <TrendingUp className="size-5 opacity-70" />
              <span className="text-2xl font-bold tabular-nums">{stats.activeProjects}</span>
            </div>
            <p className="mt-1 text-xs opacity-70">Active</p>
          </CardContent>
        </Card>
        <Card className="bg-emerald-700 text-white border-0">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <CheckCircle2 className="size-5 opacity-70" />
              <span className="text-2xl font-bold tabular-nums">{stats.completedProjects}</span>
            </div>
            <p className="mt-1 text-xs opacity-70">Completed</p>
          </CardContent>
        </Card>
        <Card className="bg-[hsl(211,36%,35%)] text-white border-0">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <ListChecks className="size-5 opacity-70" />
              <span className="text-2xl font-bold tabular-nums">{stats.totalTasks}</span>
            </div>
            <p className="mt-1 text-xs opacity-70">Total Tasks</p>
          </CardContent>
        </Card>
        <Card className="bg-amber-600 text-white border-0">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <Clock className="size-5 opacity-70" />
              <span className="text-2xl font-bold tabular-nums">{stats.inProgressTasks}</span>
            </div>
            <p className="mt-1 text-xs opacity-70">In Progress</p>
          </CardContent>
        </Card>
        <Card className="border-0 bg-[hsl(211,36%,22%)] text-white relative overflow-hidden">
          <CardContent className="p-4 relative z-10">
            <div className="flex items-center justify-between">
              <TrendingUp className="size-5 opacity-70" />
              <span className="text-2xl font-bold tabular-nums">{stats.avgCompletion}%</span>
            </div>
            <p className="mt-1 text-xs opacity-70">Avg Completion</p>
          </CardContent>
          <div className="absolute -right-4 -bottom-4 opacity-20">
            <ResponsiveContainer width={80} height={80}>
              <RadialBarChart innerRadius="60%" outerRadius="100%" data={radialData} startAngle={180} endAngle={0}>
                <RadialBar dataKey="value" cornerRadius={10} />
              </RadialBarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Charts row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {/* Task Donut */}
        <Card>
          <CardHeader className="pb-0">
            <CardTitle className="text-sm font-medium text-muted-foreground">Tasks Overview</CardTitle>
          </CardHeader>
          <CardContent className="flex items-center justify-center pb-4">
            <div className="relative">
              <ResponsiveContainer width={180} height={180}>
                <PieChart>
                  <Pie
                    data={taskPieData}
                    dataKey="value"
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={80}
                    paddingAngle={3}
                    strokeWidth={0}
                  >
                    {taskPieData.map((_, i) => (
                      <Cell key={i} fill={TASK_PIE_COLORS[i % TASK_PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ background: "hsl(211 36% 25%)", border: "none", borderRadius: 8, color: "#fff", fontSize: 12 }}
                    itemStyle={{ color: "#fff" }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-bold">{stats.totalTasks}</span>
                <span className="text-[10px] text-muted-foreground">tasks</span>
              </div>
            </div>
            <div className="ml-2 space-y-1.5">
              {taskPieData.map((t, i) => (
                <div key={t.name} className="flex items-center gap-2 text-xs">
                  <span className="size-2.5 rounded-full" style={{ backgroundColor: TASK_PIE_COLORS[i] }} />
                  <span className="capitalize text-muted-foreground">{t.name}</span>
                  <span className="font-semibold ml-auto tabular-nums">{t.value}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Project Completion Bar */}
        <Card>
          <CardHeader className="pb-0">
            <CardTitle className="text-sm font-medium text-muted-foreground">Project Completion</CardTitle>
          </CardHeader>
          <CardContent className="pt-2">
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={projectBarData} layout="vertical" margin={{ left: 4, right: 12, top: 4, bottom: 4 }}>
                <XAxis type="number" domain={[0, 100]} hide />
                <YAxis type="category" dataKey="name" width={130} tick={{ fontSize: 10, fill: "hsl(218 12% 54%)" }} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{ background: "hsl(211 36% 25%)", border: "none", borderRadius: 8, color: "#fff", fontSize: 12 }}
                  formatter={(value) => [`${value}%`, "Completion"]}
                />
                <Bar dataKey="completion" fill="#10b981" radius={[0, 4, 4, 0]} barSize={14} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Projects by Status Donut */}
        <Card>
          <CardHeader className="pb-0">
            <CardTitle className="text-sm font-medium text-muted-foreground">Projects by Status</CardTitle>
          </CardHeader>
          <CardContent className="flex items-center justify-center pb-4">
            <div className="relative">
              <ResponsiveContainer width={180} height={180}>
                <PieChart>
                  <Pie
                    data={projectPieData}
                    dataKey="value"
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={80}
                    paddingAngle={3}
                    strokeWidth={0}
                  >
                    {projectPieData.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ background: "hsl(211 36% 25%)", border: "none", borderRadius: 8, color: "#fff", fontSize: 12 }}
                    itemStyle={{ color: "#fff" }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-bold">{stats.totalProjects}</span>
                <span className="text-[10px] text-muted-foreground">projects</span>
              </div>
            </div>
            <div className="ml-2 space-y-1.5">
              {projectPieData.map((p, i) => (
                <div key={p.name} className="flex items-center gap-2 text-xs">
                  <span className="size-2.5 rounded-full" style={{ backgroundColor: PIE_COLORS[i] }} />
                  <span className="capitalize text-muted-foreground">{p.name}</span>
                  <span className="font-semibold ml-auto tabular-nums">{p.value}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main grid */}
      <div className="grid gap-4 lg:grid-cols-2 [&>*]:min-h-0">
        {/* Recent Projects */}
        <Card className="flex min-h-[420px] flex-col overflow-hidden">
          <CardHeader className="flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Recent Projects</CardTitle>
            <Link href="/dashboard/projects" className="text-xs text-primary hover:underline flex items-center gap-1">
              View all <ArrowRight className="size-3" />
            </Link>
          </CardHeader>
          <CardContent className="flex-1 p-0">
            <div className="h-full divide-y divide-border overflow-y-auto">
              {stats.projectsSummary.map((p) => (
                <Link
                  key={p.id}
                  href={`/dashboard/projects/${p.id}`}
                  className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/50"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{p.name}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      {p.customerName && (
                        <span className="text-[10px] text-muted-foreground">{p.customerName}</span>
                      )}
                      <span className="text-[10px] text-muted-foreground">{p.taskCount} tasks</span>
                      {p.endDate && (
                        <span className="text-[10px] text-muted-foreground">Due {formatDate(p.endDate)}</span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1.5">
                      <div className="h-1.5 w-16 rounded-full bg-muted overflow-hidden">
                        <div
                          className="h-full rounded-full bg-emerald-500"
                          style={{ width: `${p.completion}%` }}
                        />
                      </div>
                      <span className="text-[10px] tabular-nums text-muted-foreground w-7 text-right">{p.completion}%</span>
                    </div>
                    <Badge variant="outline" className={`text-[9px] px-1.5 py-0 ${statusColors[p.status] ?? ""}`}>
                      {p.status.replace("_", " ")}
                    </Badge>
                  </div>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Recent Tasks */}
        <Card className="flex min-h-[420px] flex-col overflow-hidden">
          <CardHeader className="flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Recent Activity</CardTitle>
            <Link href="/dashboard/kanban" className="text-xs text-primary hover:underline flex items-center gap-1">
              Kanban <ArrowRight className="size-3" />
            </Link>
          </CardHeader>
          <CardContent className="flex-1 p-0">
            <div className="h-full divide-y divide-border overflow-y-auto">
              {stats.recentTasks.map((t) => {
                const Icon = taskStatusIcons[t.status] ?? Circle;
                return (
                  <div key={t.id} className="flex items-start gap-2.5 px-4 py-2.5">
                    <Icon className={`size-4 mt-0.5 shrink-0 ${taskStatusColors[t.status] ?? ""}`} />
                    <div className="flex-1 min-w-0">
                      <p className={`text-xs font-medium truncate ${t.status === "completed" ? "line-through text-muted-foreground" : ""}`}>
                        {t.title}
                      </p>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className="text-[10px] text-primary/70 font-medium truncate max-w-[120px]">{t.projectName}</span>
                        {t.assignedToName && (
                          <span className="text-[10px] text-muted-foreground">• {t.assignedToName}</span>
                        )}
                      </div>
                    </div>
                    <span className="text-[10px] text-muted-foreground whitespace-nowrap mt-0.5"><TimeAgo date={t.updatedAt} /></span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Professional summary strip */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="border-0 bg-linear-to-br from-slate-900 to-slate-800 text-white">
          <CardHeader className="pb-1">
            <CardTitle className="text-sm font-medium opacity-80">Workload Health</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="flex items-center gap-2 opacity-80">
                <Clock className="size-4" />
                In progress
              </span>
              <span className="text-lg font-semibold tabular-nums">{stats.inProgressTasks}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="flex items-center gap-2 opacity-80">
                <CheckCircle2 className="size-4" />
                Completed
              </span>
              <span className="text-lg font-semibold tabular-nums">{stats.completedTasks}</span>
            </div>
            <div className="h-2 rounded-full bg-white/20 overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-400"
                style={{ width: `${Math.round((stats.completedTasks / taskTotal) * 100)}%` }}
              />
            </div>
            <p className="text-xs opacity-70">
              Completion ratio: {Math.round((stats.completedTasks / taskTotal) * 100)}%
            </p>
          </CardContent>
        </Card>

        <Card className="border border-border/70 bg-linear-to-br from-blue-500/10 via-indigo-500/10 to-violet-500/10">
          <CardHeader className="pb-1">
            <CardTitle className="text-sm font-medium">Commercial Snapshot</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="flex items-center gap-2 text-muted-foreground">
                <Building2 className="size-4" />
                Customers
              </span>
              <span className="text-lg font-semibold tabular-nums">{stats.totalCustomers}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="flex items-center gap-2 text-muted-foreground">
                <Truck className="size-4" />
                Suppliers
              </span>
              <span className="text-lg font-semibold tabular-nums">{stats.totalSuppliers}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="flex items-center gap-2 text-muted-foreground">
                <BriefcaseBusiness className="size-4" />
                Active projects
              </span>
              <span className="text-lg font-semibold tabular-nums">{stats.activeProjects}</span>
            </div>
          </CardContent>
        </Card>

        <Card className="border border-border/70 bg-linear-to-br from-emerald-500/10 via-cyan-500/10 to-sky-500/10">
          <CardHeader className="pb-1">
            <CardTitle className="text-sm font-medium">Resources</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="flex items-center gap-2 text-muted-foreground">
                <Boxes className="size-4" />
                Products
              </span>
              <span className="text-lg font-semibold tabular-nums">{stats.totalProducts}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="flex items-center gap-2 text-muted-foreground">
                <ListChecks className="size-4" />
                Services
              </span>
              <span className="text-lg font-semibold tabular-nums">{stats.totalServices}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="flex items-center gap-2 text-muted-foreground">
                <Users className="size-4" />
                Team
              </span>
              <span className="text-lg font-semibold tabular-nums">{stats.totalUsers}</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
