import { createHash, createHmac, randomBytes, randomInt } from "node:crypto";
import cloudinary from "cloudinary";
import { prisma } from "@/lib/prisma";

// Easy to read on a printed card: no 0/O, 1/I/L, 2/Z, 5/S, G or U.
const ALPHABET = "ABCDEFHJKMNPQRTVWXY346789";
export const CODE_LENGTH = 4;
export const CARD_SIZE = 10;
export const SESSION_MINUTES = 10;
export const MAX_FAILURES = 5;
export const LOCK_MINUTES = 15;
export const MAX_FILE_BYTES = 10 * 1024 * 1024;
export const FOLDER = "print-box";
export const SESSION_COOKIE = "print_session";

cloudinary.v2.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

export const cld = cloudinary.v2;

export function normalizeCode(value: string) {
  return value.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

// Codes are short, so a plain hash could be reversed by trying them all.
// A keyed hash means a copy of the database alone reveals nothing.
export function hashCode(code: string) {
  const key = process.env.PRINT_CODE_SECRET || process.env.AUTH_SECRET;
  if (!key) throw new Error("PRINT_CODE_SECRET or AUTH_SECRET must be set");
  return createHmac("sha256", key).update(normalizeCode(code)).digest("hex");
}

export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function newToken() {
  return randomBytes(32).toString("base64url");
}

function randomCode() {
  return Array.from({ length: CODE_LENGTH }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
}

// Each new code must not match any code ever issued, used or not.
export async function issueCodes(count: number, fileId: string | null = null) {
  const codes: string[] = [];
  while (codes.length < count) {
    const code = randomCode();
    if (codes.includes(code)) continue;
    const taken = await prisma.printCode.findUnique({ where: { codeHash: hashCode(code) } });
    if (!taken) codes.push(code);
  }
  await prisma.printCode.createMany({
    data: codes.map((code) => ({ codeHash: hashCode(code), fileId })),
  });
  return codes;
}

export async function codesLeft() {
  return prisma.printCode.count({ where: { fileId: null, usedAt: null, cancelledAt: null } });
}

// Five wrong codes within fifteen minutes lock the page for everyone, which
// is fine for a box with a single owner and stops anyone guessing for long.
export async function lockedUntil() {
  const since = new Date(Date.now() - LOCK_MINUTES * 60_000);
  const recent = await prisma.printFailure.findMany({
    where: { createdAt: { gt: since } },
    orderBy: { createdAt: "desc" },
    take: MAX_FAILURES,
  });
  if (recent.length < MAX_FAILURES) return null;
  return new Date(recent[MAX_FAILURES - 1].createdAt.getTime() + LOCK_MINUTES * 60_000);
}

export async function activeSession(token: string | undefined) {
  if (!token) return null;
  return prisma.printSession.findFirst({
    where: { tokenHash: hashToken(token), endedAt: null, expiresAt: { gt: new Date() } },
  });
}

// Files a session may see: a card code shows every file that isn't hidden,
// and a code made for one hidden file shows only that file.
export function filesFor(session: { fileId: string | null }) {
  return prisma.printFile.findMany({
    where: session.fileId ? { id: session.fileId } : { hidden: false },
    orderBy: { createdAt: "asc" },
  });
}

export function downloadUrl(
  file: { publicId: string; resourceType: string; format: string | null },
  inline: boolean,
) {
  return cld.utils.private_download_url(file.publicId, file.format ?? "", {
    resource_type: file.resourceType,
    type: "private",
    expires_at: Math.floor(Date.now() / 1000) + 60,
    attachment: !inline,
  });
}

export function isPhoto(file: { resourceType: string; format: string | null }) {
  return file.resourceType === "image" && file.format !== "pdf";
}
