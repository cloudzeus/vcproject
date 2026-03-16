import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { uploadToBunny } from "@/lib/bunny";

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

  const folder = (formData.get("folder") as string | null) ?? "files";
  const files = formData.getAll("files");
  const validFiles = files.filter(
    (f): f is File => f instanceof File && f.size > 0 && !!f.name
  );

  if (validFiles.length === 0) {
    return NextResponse.json({ error: "No files provided" }, { status: 400 });
  }

  const results: { name: string; url: string; size: number; mimeType: string }[] = [];
  const errors: string[] = [];

  for (const file of validFiles) {
    try {
      const buffer = Buffer.from(await file.arrayBuffer());
      const mime = file.type || "application/octet-stream";
      const url = await uploadToBunny(buffer, folder, file.name, mime);
      results.push({ name: file.name, url, size: file.size, mimeType: mime });
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Upload failed";
      errors.push(`${file.name}: ${msg}`);
    }
  }

  if (results.length === 0) {
    return NextResponse.json(
      { error: errors.join("; ") || "All uploads failed" },
      { status: 500 }
    );
  }

  return NextResponse.json({
    files: results,
    errors: errors.length > 0 ? errors : undefined,
  });
}
