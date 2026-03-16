import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { getProjectsReport } from "@/lib/actions/reports";
import { ProjectsReportClient } from "@/components/reports/projects-report-client";

export const dynamic = "force-dynamic";

export default async function ProjectsReportPage() {
  const session = await auth();
  if (!session?.user) redirect("/");

  const report = await getProjectsReport();

  return (
    <div className="flex flex-1 flex-col gap-4">
      <div>
        <h1 className="text-lg font-semibold">Projects Report</h1>
        <p className="text-sm text-muted-foreground">
          Overview of all projects with KPIs
        </p>
      </div>
      <ProjectsReportClient report={report} />
    </div>
  );
}
