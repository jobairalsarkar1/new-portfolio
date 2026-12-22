import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, activeSession, downloadUrl } from "@/lib/printBox";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const PRIVATE_HEADERS = {
  "Cache-Control": "no-store",
  "Referrer-Policy": "no-referrer",
  "X-Robots-Tag": "noindex",
};

// Hands the shop a Cloudinary link that works for one minute, and only to a
// browser holding a live print session that is allowed to see this file.
export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const session = await activeSession(request.cookies.get(SESSION_COOKIE)?.value);
  if (!session) {
    return NextResponse.redirect(new URL("/print", request.url), { headers: PRIVATE_HEADERS });
  }

  const file = await prisma.printFile.findUnique({ where: { id } });
  const allowed = file && (session.fileId ? file.id === session.fileId : !file.hidden);
  if (!allowed) {
    return new NextResponse("Not found", { status: 404, headers: PRIVATE_HEADERS });
  }

  const inline = request.nextUrl.searchParams.get("download") !== "1";
  return NextResponse.redirect(downloadUrl(file, inline), { status: 302, headers: PRIVATE_HEADERS });
}
