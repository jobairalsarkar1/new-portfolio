import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAdmin } from "@/lib/isAdmin";
import { cld } from "@/lib/printBox";

type Context = { params: Promise<{ id: string }> };

// Rename a file, or hide it from card codes.
export async function PATCH(request: Request, context: Context) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await context.params;
  const body = (await request.json().catch(() => ({}))) as { name?: string; hidden?: boolean };

  const data: { name?: string; hidden?: boolean } = {};
  if (typeof body.name === "string" && body.name.trim()) data.name = body.name.trim().slice(0, 80);
  if (typeof body.hidden === "boolean") data.hidden = body.hidden;

  const file = await prisma.printFile.update({ where: { id }, data }).catch(() => null);
  if (!file) return NextResponse.json({ error: "File not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}

// Delete from Cloudinary first, then the record, so nothing is left behind
// that the dashboard can no longer see.
export async function DELETE(_request: Request, context: Context) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await context.params;

  const file = await prisma.printFile.findUnique({ where: { id } });
  if (!file) return NextResponse.json({ error: "File not found" }, { status: 404 });

  await cld.uploader.destroy(file.publicId, {
    type: "private",
    resource_type: file.resourceType,
    invalidate: true,
  });
  await prisma.printFile.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
