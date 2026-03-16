import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { getContacts } from "@/lib/actions/contacts";
import { ContactsClient } from "@/components/contacts/contacts-client";

export const dynamic = "force-dynamic";

export default async function SuppliersPage() {
  const session = await auth();
  if (!session?.user) redirect("/");

  const contacts = await getContacts("supplier");

  return (
    <div className="flex flex-1 flex-col gap-4">
      <div>
        <h1 className="text-lg font-semibold">Suppliers</h1>
        <p className="text-sm text-muted-foreground">
          Manage your suppliers
        </p>
      </div>
      <ContactsClient initialContacts={contacts} type="supplier" />
    </div>
  );
}
