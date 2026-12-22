import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAdmin } from "@/lib/isAdmin";

// For a lost card: every unused code stops working and any open shop
// session ends straight away.
export async function POST() {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const now = new Date();
  const [codes] = await Promise.all([
    prisma.printCode.updateMany({ where: { usedAt: null, cancelledAt: null }, data: { cancelledAt: now } }),
    prisma.printSession.updateMany({ where: { endedAt: null }, data: { endedAt: now } }),
  ]);
  return NextResponse.json({ cancelled: codes.count });
}
