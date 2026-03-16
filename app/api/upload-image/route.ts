import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { uploadMediaFile } from "@/lib/bunny";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid form data" }, { status: 400 });
  }

  const raw = formData.get("file");
  const folder = (formData.get("folder") as string | null) ?? "uploads";
  const file = raw instanceof File && raw.size > 0 && raw.name ? raw : null;

  if (!file) {
    return NextResponse.json({ error: "No file provided" }, { status: 400 });
  }

  try {
    const url = await uploadMediaFile(file, folder);
    return NextResponse.json({ url });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Upload failed";
    console.error("Image upload error:", e);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
