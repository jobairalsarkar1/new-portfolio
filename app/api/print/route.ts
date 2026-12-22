import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAdmin } from "@/lib/isAdmin";
import { codesLeft, isPhoto } from "@/lib/printBox";

export const dynamic = "force-dynamic";

// Everything the dashboard shows: files, how many card codes are unused, and
// whether a shop computer has the box open right now.
export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [files, left, openSessions] = await Promise.all([
    prisma.printFile.findMany({ orderBy: { createdAt: "asc" } }),
    codesLeft(),
    prisma.printSession.count({ where: { endedAt: null, expiresAt: { gt: new Date() } } }),
  ]);

  return NextResponse.json({
    files: files.map((file) => ({
      id: file.id,
      name: file.name,
      fileName: file.fileName,
      size: file.size,
      hidden: file.hidden,
      photo: isPhoto(file),
      createdAt: file.createdAt,
    })),
    codesLeft: left,
    openSessions,
  });
}
