import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAdmin } from "@/lib/isAdmin";

export const dynamic = "force-dynamic";

// The dashboard's project list, without the long descriptions. The public
// /api/projects route is left as it is for the portfolio.
export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const projects = await prisma.project.findMany({
    orderBy: [{ priority: "desc" }, { createdAt: "desc" }],
    select: {
      id: true,
      name: true,
      slug: true,
      coverImage: true,
      heroImage: true,
      link: true,
      gitLink: true,
      priority: true,
      updatedAt: true,
      _count: { select: { skills: true } },
    },
  });

  return NextResponse.json({ data: projects });
}
