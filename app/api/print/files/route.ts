import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAdmin } from "@/lib/isAdmin";
import { FOLDER, MAX_FILE_BYTES, cld } from "@/lib/printBox";

// Saves a file the browser has just uploaded. Its details are read back from
// Cloudinary rather than trusted from the request.
export async function POST(request: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await request.json().catch(() => null)) as {
    publicId?: string;
    resourceType?: string;
    name?: string;
    fileName?: string;
    hidden?: boolean;
  } | null;
  const publicId = body?.publicId ?? "";
  const resourceType = body?.resourceType ?? "";
  if (!publicId.startsWith(`${FOLDER}/`) || !["image", "raw", "video"].includes(resourceType)) {
    return NextResponse.json({ error: "Invalid upload" }, { status: 400 });
  }

  const asset = await cld.api
    .resource(publicId, { type: "private", resource_type: resourceType })
    .catch(() => null);
  if (!asset) return NextResponse.json({ error: "Upload not found" }, { status: 404 });

  if (asset.bytes > MAX_FILE_BYTES) {
    await cld.uploader.destroy(publicId, { type: "private", resource_type: resourceType, invalidate: true });
    return NextResponse.json({ error: "Files can be up to 10 MB" }, { status: 413 });
  }

  const fileName = (body?.fileName || publicId.split("/").pop() || "file").slice(0, 200);
  const name = (body?.name || fileName.replace(/\.[^.]+$/, "")).trim().slice(0, 80) || "Untitled";

  const file = await prisma.printFile.create({
    data: {
      name,
      fileName,
      size: asset.bytes,
      publicId,
      resourceType,
      format: asset.format ?? null,
      hidden: body?.hidden === true,
    },
  });
  return NextResponse.json({ id: file.id }, { status: 201 });
}
