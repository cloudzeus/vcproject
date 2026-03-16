import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { uploadMediaFile } from "@/lib/bunny";

/**
 * POST /api/upload-avatar
 * Body: multipart/form-data with "avatar" (file).
 * Returns: { url: string } or { error: string }.
 * Auth required.
 */
export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Invalid form data" },
      { status: 400 }
    );
  }

  const raw = formData.get("avatar");
  const file =
    raw instanceof File && raw.size > 0 && raw.name ? raw : null;

  if (!file) {
    return NextResponse.json(
      { error: "No avatar file: send multipart/form-data with field 'avatar'" },
      { status: 400 }
    );
  }

  const allowedTypes = [
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/gif",
    "image/webp",
    "image/bmp",
    "image/tiff",
    "image/svg+xml",
  ];
  if (file.type && !allowedTypes.includes(file.type)) {
    return NextResponse.json(
      { error: `Unsupported file type: ${file.type}` },
      { status: 400 }
    );
  }

  const targetUserId =
    session.user.role === "admin"
      ? (formData.get("userId") as string | null)?.trim() || session.user.id
      : session.user.id;

  try {
    const url = await uploadMediaFile(file, `avatars/${targetUserId}`);
    return NextResponse.json({ url });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Upload failed";
    console.error("Avatar upload error:", e);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
