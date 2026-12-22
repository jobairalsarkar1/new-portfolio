"use client";

import { useEffect, useState, useTransition } from "react";
import { finish } from "./actions";

type File = { id: string; name: string; detail: string; photo: boolean };

const SESSION_MS = 10 * 60_000;

export default function PrintFiles({
  files,
  expiresAt,
  msLeft,
}: {
  files: File[];
  expiresAt: string;
  msLeft: number;
}) {
  const end = new Date(expiresAt).getTime();
  // Start from the server's count so the first render matches, then follow the clock.
  const [left, setLeft] = useState(msLeft);
  const [note, setNote] = useState("");
  const [pending, startTransition] = useTransition();

  // finish() ends the session and moves to the locked screen.
  const close = () => startTransition(() => finish());

  useEffect(() => {
    const timer = window.setInterval(() => {
      const remaining = end - Date.now();
      setLeft(remaining);
      if (remaining <= 0) {
        window.clearInterval(timer);
        close();
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [end]);

  const seconds = Math.max(0, Math.ceil(left / 1000));
  const clock = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

  return (
    <main className="pb-wrap">
      <div className="pb-track" aria-hidden>
        <span style={{ width: `${Math.max(0, Math.min(100, (left / SESSION_MS) * 100))}%` }} />
      </div>
      <div className="pb-head">
        <div>
          <h1>Your files</h1>
          <p className="pb-sub">
            Locks automatically in <span className="pb-time">{clock}</span>
          </p>
        </div>
        <button className="pb-button" onClick={close} disabled={pending}>
          Finish and lock
        </button>
      </div>

      {files.length === 0 ? (
        <p className="pb-empty">No files here yet. Add them from your dashboard at home.</p>
      ) : (
        <div className="pb-grid">
          {files.map((file) => (
            <div className="pb-card" key={file.id}>
              <div>
                <strong>{file.name}</strong>
                <p className="pb-sub">{file.detail}</p>
              </div>
              <a
                className="pb-button"
                href={`/print/file/${file.id}${file.photo ? "?download=1" : ""}`}
                target={file.photo ? undefined : "_blank"}
                rel="noreferrer"
                onClick={() =>
                  setNote(
                    file.photo
                      ? `${file.name} is downloading. Open it in the shop's photo software to set the size.`
                      : `${file.name} opened in a new tab. Press Ctrl + P there to print.`,
                  )
                }
              >
                {file.photo ? "Download" : "Open to print"}
              </a>
            </div>
          ))}
        </div>
      )}
      <p className="pb-note" role="status">
        {note}
      </p>
    </main>
  );
}
