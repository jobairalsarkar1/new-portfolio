import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAdmin } from "@/lib/isAdmin";

export const dynamic = "force-dynamic";

// The dashboard's skill list with a project count instead of full copies of
// every project. The public /api/skills route is left as it is.
export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const skills = await prisma.skill.findMany({
    orderBy: [{ priority: "desc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      iconUrl: true,
      needsBg: true,
      priority: true,
      _count: { select: { projects: true } },
    },
  });

  return NextResponse.json({ data: skills });
}
