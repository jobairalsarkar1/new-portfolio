import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

// The role saved in the sign-in token can be out of date, so admin-only
// actions check the database as well. Removing someone's admin role then
// takes effect straight away, not at their next sign-in.
export async function isAdmin() {
  const session = await auth();
  const email = session?.user?.email;
  if (!email || session.user?.role !== "ADMIN") return false;
  const user = await prisma.user.findUnique({ where: { email }, select: { role: true } });
  return user?.role === "ADMIN";
}
