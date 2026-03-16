import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { getDailyTasksReport } from "@/lib/actions/reports";
import { DailyReportClient } from "@/components/reports/daily-report-client";

export const dynamic = "force-dynamic";

export default async function DailyReportPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const session = await auth();
  if (!session?.user) redirect("/");

  const { date } = await searchParams;
  const report = await getDailyTasksReport(date);

  return (
    <div className="flex flex-1 flex-col gap-4">
      <div>
        <h1 className="text-lg font-semibold">Daily Tasks Report</h1>
        <p className="text-sm text-muted-foreground">
          Tasks activity by day and team member
        </p>
      </div>
      <DailyReportClient report={report} />
    </div>
  );
}
