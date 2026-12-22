import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAdmin } from "@/lib/isAdmin";

export const dynamic = "force-dynamic";

// Everything the dashboard Overview shows, in one small response.
export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const now = new Date();

  const [projects, skills, images, users, messages, messagesThisWeek, recent, printFiles, hiddenFiles, codesLeft, openSessions, lastSession] =
    await Promise.all([
      prisma.project.count(),
      prisma.skill.count(),
      prisma.image.count(),
      prisma.user.count(),
      prisma.contactMessage.count(),
      prisma.contactMessage.count({ where: { createdAt: { gte: weekAgo } } }),
      prisma.contactMessage.findMany({
        orderBy: { createdAt: "desc" },
        take: 4,
        select: { id: true, name: true, email: true, message: true, createdAt: true },
      }),
      prisma.printFile.count(),
      prisma.printFile.count({ where: { hidden: true } }),
      prisma.printCode.count({ where: { fileId: null, usedAt: null, cancelledAt: null } }),
      prisma.printSession.count({ where: { endedAt: null, expiresAt: { gt: now } } }),
      prisma.printSession.findFirst({ orderBy: { createdAt: "desc" }, select: { createdAt: true } }),
    ]);

  return NextResponse.json({
    counts: { projects, skills, images, users, messages, messagesThisWeek },
    recentMessages: recent.map((m) => ({ ...m, message: m.message.slice(0, 160) })),
    print: { files: printFiles, hidden: hiddenFiles, codesLeft, openSessions, lastOpened: lastSession?.createdAt ?? null },
  });
}
