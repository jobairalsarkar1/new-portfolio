import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { auth } from "@/auth";

// Only the dashboard and the sign-in page need a session check, so the rest
// of the site never runs this.
export default async function middleware(req: NextRequest) {
  const session = await auth();
  const { pathname, search } = req.nextUrl;
  const isAdmin = session?.user?.role === "ADMIN";

  if (pathname.startsWith("/sign-in")) {
    if (!session) return NextResponse.next();
    return NextResponse.redirect(new URL(isAdmin ? "/jas-dashboard" : "/", req.url));
  }

  // Dashboard: signed-out visitors sign in first, then come back here.
  if (!session) {
    const signIn = new URL("/sign-in", req.url);
    signIn.searchParams.set("callbackUrl", pathname + search);
    return NextResponse.redirect(signIn);
  }

  if (!isAdmin) return NextResponse.redirect(new URL("/unauthorized", req.url));

  return NextResponse.next();
}

export const config = {
  matcher: ["/jas-dashboard/:path*", "/sign-in"],
};
