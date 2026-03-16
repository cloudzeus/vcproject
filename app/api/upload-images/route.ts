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

  const folder = (formData.get("folder") as string | null) ?? "products";
  const files = formData.getAll("files");
  const imageFiles = files.filter(
    (f): f is File => f instanceof File && f.size > 0 && !!f.name
  );

  if (imageFiles.length === 0) {
    return NextResponse.json({ error: "No files provided" }, { status: 400 });
  }

  const urls: string[] = [];
  const errors: string[] = [];

  for (const file of imageFiles) {
    try {
      const url = await uploadMediaFile(file, folder);
      urls.push(url);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Upload failed";
      errors.push(`${file.name}: ${msg}`);
    }
  }

  if (urls.length === 0) {
    return NextResponse.json(
      { error: errors.join("; ") || "All uploads failed" },
      { status: 500 }
    );
  }

  return NextResponse.json({ urls, errors: errors.length > 0 ? errors : undefined });
}
