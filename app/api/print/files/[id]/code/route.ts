import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAdmin } from "@/lib/isAdmin";
import { issueCodes } from "@/lib/printBox";

// A single code that opens only this file. Making a new one cancels the last.
export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await context.params;

  const file = await prisma.printFile.findUnique({ where: { id } });
  if (!file) return NextResponse.json({ error: "File not found" }, { status: 404 });

  await prisma.printCode.updateMany({
    where: { fileId: id, usedAt: null, cancelledAt: null },
    data: { cancelledAt: new Date() },
  });
  const [code] = await issueCodes(1, id);
  return NextResponse.json({ code });
}
