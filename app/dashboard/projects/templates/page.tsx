import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { getProjectTemplates } from "@/lib/actions/projects";
import { ProjectTemplatesClient } from "@/components/projects/project-templates-client";

export const dynamic = "force-dynamic";

export default async function ProjectTemplatesPage() {
  const session = await auth();
  if (!session?.user) redirect("/");

  const templates = await getProjectTemplates();

  return (
    <div className="flex flex-1 flex-col gap-4">
      <div>
        <h1 className="text-lg font-semibold">Project Templates</h1>
        <p className="text-sm text-muted-foreground">
          Reusable templates for creating projects with predefined tasks.
        </p>
      </div>
      <ProjectTemplatesClient initialTemplates={templates} />
    </div>
  );
}
