import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { getContacts } from "@/lib/actions/contacts";
import { getProducts } from "@/lib/actions/products";
import { ContactsClient } from "@/components/contacts/contacts-client";

export const dynamic = "force-dynamic";

export default async function CustomersPage() {
  const session = await auth();
  if (!session?.user) redirect("/");

  const [contacts, products] = await Promise.all([
    getContacts("customer"),
    getProducts(false),
  ]);

  return (
    <div className="flex flex-1 flex-col gap-4">
      <div>
        <h1 className="text-lg font-semibold">Customers</h1>
        <p className="text-sm text-muted-foreground">
          Manage your customers
        </p>
      </div>
      <ContactsClient
        initialContacts={contacts}
        products={products}
        type="customer"
      />
    </div>
  );
}
