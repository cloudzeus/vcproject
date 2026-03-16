import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/login-form";
import { LoginBackground } from "@/components/login-background";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string; error?: string }>;
}) {
  const session = await auth();
  if (session?.user) redirect("/dashboard");

  const { callbackUrl, error } = await searchParams;
  const callback = typeof callbackUrl === "string" ? callbackUrl : "/dashboard";

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden p-4">
      <LoginBackground />
      <div className="relative z-10 w-full max-w-sm">
        <LoginForm callbackUrl={callback} error={error} />
      </div>
    </main>
  );
}
