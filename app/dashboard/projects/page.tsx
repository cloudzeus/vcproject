import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { getProjectTemplates, getProjects } from "@/lib/actions/projects";
import { getContacts } from "@/lib/actions/contacts";
import { getUsers } from "@/lib/actions/users";
import { getProducts } from "@/lib/actions/products";
import { ProjectsClient } from "@/components/projects/projects-client";

export const dynamic = "force-dynamic";

export default async function ProjectsPage() {
  const session = await auth();
  if (!session?.user) redirect("/");

  const [projects, customers, users, products, services, templates] = await Promise.all([
    getProjects(),
    getContacts("customer"),
    getUsers(),
    getProducts(false),
    getProducts(true),
    getProjectTemplates(),
  ]);

  return (
    <div className="flex flex-1 flex-col gap-4">
      <div>
        <h1 className="text-lg font-semibold">Projects</h1>
        <p className="text-sm text-muted-foreground">
          Manage your projects
        </p>
      </div>
      <ProjectsClient
        initialProjects={projects}
        customers={customers}
        users={users}
        templates={templates}
        allProducts={[...products, ...services]}
      />
    </div>
  );
}
