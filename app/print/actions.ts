"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import {
  CODE_LENGTH,
  LOCK_MINUTES,
  MAX_FAILURES,
  SESSION_COOKIE,
  SESSION_MINUTES,
  hashCode,
  hashToken,
  lockedUntil,
  newToken,
  normalizeCode,
} from "@/lib/printBox";

export type UnlockResult =
  | { ok: true }
  | { ok: false; error: string }
  | { ok: false; lockedUntil: string };

export async function unlock(input: string): Promise<UnlockResult> {
  const code = normalizeCode(input);
  if (code.length !== CODE_LENGTH) return { ok: false, error: "Enter all four characters." };

  const locked = await lockedUntil();
  if (locked) return { ok: false, lockedUntil: locked.toISOString() };

  const match = await prisma.printCode.findUnique({ where: { codeHash: hashCode(code) } });
  // Claiming the code in one conditional update means it can only be used once,
  // even if it's entered on two computers at the same moment.
  const claimed = match
    ? await prisma.printCode.updateMany({
        where: { id: match.id, usedAt: null, cancelledAt: null },
        data: { usedAt: new Date() },
      })
    : { count: 0 };

  if (!match || claimed.count === 0) {
    await prisma.printFailure.create({ data: {} });
    await prisma.printFailure.deleteMany({
      where: { createdAt: { lt: new Date(Date.now() - 24 * 60 * 60_000) } },
    });
    const nowLocked = await lockedUntil();
    if (nowLocked) return { ok: false, lockedUntil: nowLocked.toISOString() };
    const recent = await prisma.printFailure.count({
      where: { createdAt: { gt: new Date(Date.now() - LOCK_MINUTES * 60_000) } },
    });
    const left = Math.max(1, MAX_FAILURES - recent);
    const reason = match ? "That code was already used or cancelled." : "That code doesn't match.";
    return { ok: false, error: `${reason} ${left} ${left === 1 ? "try" : "tries"} left.` };
  }

  await prisma.printFailure.deleteMany({});
  const token = newToken();
  const expiresAt = new Date(Date.now() + SESSION_MINUTES * 60_000);
  await prisma.printSession.create({
    data: { tokenHash: hashToken(token), codeId: match.id, fileId: match.fileId, expiresAt },
  });

  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/print",
    expires: expiresAt,
  });
  return { ok: true };
}

export async function finish() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) {
    await prisma.printSession.updateMany({
      where: { tokenHash: hashToken(token), endedAt: null },
      data: { endedAt: new Date() },
    });
  }
  store.delete({ name: SESSION_COOKIE, path: "/print" });
  redirect("/print?locked=1");
}
