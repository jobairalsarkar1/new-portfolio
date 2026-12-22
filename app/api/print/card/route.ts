import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAdmin } from "@/lib/isAdmin";
import { CARD_SIZE, issueCodes } from "@/lib/printBox";

// A fresh card replaces the old one: its unused codes stop working. The new
// codes are returned once, to print, and only their hashes are kept.
export async function POST() {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await prisma.printCode.updateMany({
    where: { fileId: null, usedAt: null, cancelledAt: null },
    data: { cancelledAt: new Date() },
  });
  const codes = await issueCodes(CARD_SIZE);
  return NextResponse.json({ codes });
}
