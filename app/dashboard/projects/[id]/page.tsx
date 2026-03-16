import { auth } from "@/auth";
import { redirect, notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getProjectTasksFlat } from "@/lib/actions/project-tasks";
import { getUsers } from "@/lib/actions/users";
import { ProjectDetailClient } from "@/components/projects/project-detail-client";

export const dynamic = "force-dynamic";

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  if (!session?.user) redirect("/");

  const { id } = await params;

  const project = await prisma.project.findUnique({
    where: { id },
    include: {
      customer: { select: { name: true } },
      assignedTo: { select: { name: true, email: true } },
      assignee: { select: { name: true, email: true } },
      _count: { select: { items: true, files: true, tasks: true } },
    },
  });

  if (!project) notFound();

  const [tasks, users] = await Promise.all([
    getProjectTasksFlat(id),
    getUsers(),
  ]);

  const projectData = {
    id: project.id,
    name: project.name,
    description: project.description,
    startDate: project.startDate,
    endDate: project.endDate,
    status: project.status,
    completion: project.completion,
    address: project.address,
    zip: project.zip,
    city: project.city,
    country: project.country,
    lat: project.lat,
    lng: project.lng,
    customerName: project.customer?.name ?? null,
    assignedToName: project.assignedTo?.name ?? project.assignedTo?.email ?? null,
    assigneeName: project.assignee?.name ?? project.assignee?.email ?? null,
    itemCount: project._count.items,
    fileCount: project._count.files,
    taskCount: project._count.tasks,
  };

  return <ProjectDetailClient project={projectData} initialTasks={tasks} users={users} />;
}
