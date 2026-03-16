/**
 * Bunny CDN Storage API – upload files. Images (except SVG) are converted to webp.
 */

import sharp from "sharp";

function getBunnyConfig() {
  const STORAGE_ZONE = process.env.BUNNY_STORAGE_ZONE;
  const STORAGE_HOST = process.env.BUNNY_STORAGE_API_HOST ?? "storage.bunnycdn.com";
  const ACCESS_KEY = process.env.BUNNY_ACCESS_KEY;
  const CDN_HOSTNAME = process.env.BUNNY_CDN_HOSTNAME;

  const missing: string[] = [];
  if (!STORAGE_ZONE?.trim()) missing.push("BUNNY_STORAGE_ZONE");
  if (!ACCESS_KEY?.trim()) missing.push("BUNNY_ACCESS_KEY");
  if (!CDN_HOSTNAME?.trim()) missing.push("BUNNY_CDN_HOSTNAME");

  if (missing.length > 0) {
    throw new Error(
      `Bunny CDN: missing env: ${missing.join(", ")}. Set them in .env (see Bunny dashboard → Storage → FTP & HTTP API).`
    );
  }

  return {
    STORAGE_ZONE: STORAGE_ZONE!,
    STORAGE_HOST,
    ACCESS_KEY: ACCESS_KEY!,
    CDN_HOSTNAME: CDN_HOSTNAME!,
  };
}

const IMAGE_MIMES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/gif",
  "image/webp",
  "image/bmp",
  "image/tiff",
]);

function isSvg(mime: string, name?: string): boolean {
  return mime === "image/svg+xml" || (name ?? "").toLowerCase().endsWith(".svg");
}

/**
 * Convert image buffer to webp (no-op for SVG or non-image).
 */
export async function convertToWebpIfMedia(
  buffer: Buffer,
  mimeType: string,
  filename?: string
): Promise<{ buffer: Buffer; mimeType: string; filename: string }> {
  if (!IMAGE_MIMES.has(mimeType) || isSvg(mimeType, filename)) {
    const base = filename ?? "file";
    const ext = base.includes(".") ? base.slice(base.lastIndexOf(".")) : "";
    return { buffer, mimeType, filename: base.endsWith(ext) ? base : `${base}${ext}` };
  }

  const out = await sharp(buffer)
    .webp({ quality: 85 })
    .toBuffer();

  const baseName = filename
    ? filename.replace(/\.[^.]+$/i, "")
    : "image";
  return {
    buffer: out,
    mimeType: "image/webp",
    filename: `${baseName}.webp`,
  };
}

/**
 * Upload a buffer to Bunny Storage. Returns the public CDN URL.
 * pathPrefix e.g. "avatars/userId"
 */
export async function uploadToBunny(
  buffer: Buffer,
  pathPrefix: string,
  filename: string,
  mimeType: string
): Promise<string> {
  const { STORAGE_ZONE, STORAGE_HOST, ACCESS_KEY, CDN_HOSTNAME } = getBunnyConfig();

  const path = pathPrefix.replace(/\/+$/, "");
  const uploadUrl = `https://${STORAGE_HOST}/${STORAGE_ZONE}/${path}/${filename}`;

  const res = await fetch(uploadUrl, {
    method: "PUT",
    headers: {
      AccessKey: ACCESS_KEY,
      "Content-Type": mimeType,
    },
    body: new Uint8Array(buffer),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Bunny upload failed (${res.status}): ${text || res.statusText}`);
  }

  return `https://${CDN_HOSTNAME}/${path}/${filename}`;
}

/**
 * Process a file: convert to webp if image (not SVG), then upload to Bunny.
 */
export async function uploadMediaFile(
  file: File,
  pathPrefix: string
): Promise<string> {
  const buffer = Buffer.from(await file.arrayBuffer());
  const mime = file.type || "application/octet-stream";
  const name = file.name || "file";

  const { buffer: outBuffer, mimeType, filename } = await convertToWebpIfMedia(
    buffer,
    mime,
    name
  );

  return uploadToBunny(outBuffer, pathPrefix, filename, mimeType);
}
