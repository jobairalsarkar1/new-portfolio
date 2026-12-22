import { cookies } from "next/headers";
import { SESSION_COOKIE, activeSession, filesFor, isPhoto, lockedUntil } from "@/lib/printBox";
import CodeEntry, { Brand } from "./CodeEntry";
import PrintFiles from "./PrintFiles";

export const dynamic = "force-dynamic";

export default async function PrintPage({
  searchParams,
}: {
  searchParams: Promise<{ locked?: string }>;
}) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const session = await activeSession(token);

  if (!session && (await searchParams).locked) return <Locked />;

  if (!session) {
    const locked = await lockedUntil();
    return <CodeEntry lockedUntil={locked?.toISOString() ?? null} />;
  }

  const files = await filesFor(session);
  return (
    <PrintFiles
      expiresAt={session.expiresAt.toISOString()}
      msLeft={Math.floor((session.expiresAt.getTime() - Date.now()) / 1000) * 1000}
      files={files.map((file) => ({
        id: file.id,
        name: file.name,
        detail: `${(file.format ?? file.fileName.split(".").pop() ?? "file").toUpperCase()}, ${formatSize(file.size)}`,
        photo: isPhoto(file),
      }))}
    />
  );
}

function formatSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function Locked() {
  return (
    <main className="pb-wrap pb-center">
      <Brand />
      <h1>Locked</h1>
      <p className="pb-sub">Ask the shop to delete anything they downloaded</p>
      <p className="pb-sub" style={{ marginBottom: 24 }}>
        and to empty the Recycle Bin.
      </p>
      <a className="pb-button" href="/print">
        Enter another code
      </a>
    </main>
  );
}
