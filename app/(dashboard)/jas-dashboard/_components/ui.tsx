"use client";

import { useEffect, type ReactNode } from "react";
import axios from "axios";

export const fetcher = (url: string) => axios.get(url).then((res) => res.data);

// Our API sends { error: "text" }; some services send { error: { message } }.
export function errorText(error: unknown, fallback: string) {
  if (!axios.isAxiosError(error)) return fallback;
  const detail = error.response?.data?.error;
  if (typeof detail === "string") return detail;
  return typeof detail?.message === "string" ? detail.message : fallback;
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="d-head">
      <div>
        {eyebrow && <p className="d-eyebrow">{eyebrow}</p>}
        <h1 className="d-title">{title}</h1>
        {description && <p className="d-sub">{description}</p>}
      </div>
      {actions && <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>{actions}</div>}
    </header>
  );
}

export function Skeleton({ width = "100%", height = 14 }: { width?: number | string; height?: number }) {
  return <span className="d-skel" style={{ width, height }} aria-hidden />;
}

// Placeholder rows shown while a table loads, so the page keeps its shape.
export function SkeletonRows({ rows = 5, cols }: { rows?: number; cols: number }) {
  return (
    <>
      {Array.from({ length: rows }, (_, r) => (
        <tr key={r} aria-hidden>
          {Array.from({ length: cols }, (_, c) => (
            <td key={c}>
              <Skeleton width={c === 0 ? "70%" : "45%"} />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="d-empty">
      <strong>{title}</strong>
      {children}
    </div>
  );
}

export function Notice({ tone = "neutral", children }: { tone?: "neutral" | "danger" | "ok"; children: ReactNode }) {
  const cls = tone === "danger" ? "d-notice d-notice-danger" : tone === "ok" ? "d-notice d-notice-ok" : "d-notice";
  return (
    <div className={cls} role={tone === "danger" ? "alert" : "status"}>
      {children}
    </div>
  );
}

export function Modal({
  title,
  description,
  onClose,
  wide,
  children,
}: {
  title: string;
  description?: ReactNode;
  onClose: () => void;
  wide?: boolean;
  children: ReactNode;
}) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="d-modal-scrim" onClick={onClose}>
      <div
        className={wide ? "d-modal d-modal-wide" : "d-modal"}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(event) => event.stopPropagation()}
      >
        <h2 className="d-modal-title">{title}</h2>
        {description && <p className="d-small d-muted" style={{ margin: "0 0 16px" }}>{description}</p>}
        {children}
      </div>
    </div>
  );
}

export function ConfirmDialog({
  title,
  description,
  confirmLabel,
  busy,
  onConfirm,
  onClose,
}: {
  title: string;
  description: ReactNode;
  confirmLabel: string;
  busy?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Modal title={title} description={description} onClose={busy ? () => {} : onClose}>
      <div className="d-modal-foot">
        <button className="d-btn" onClick={onClose} disabled={busy}>
          Cancel
        </button>
        <button className="d-btn d-btn-danger" onClick={onConfirm} disabled={busy}>
          {busy ? "Working…" : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}

export function formatDate(value: string | Date, withTime = false) {
  return new Intl.DateTimeFormat("en", withTime ? { dateStyle: "medium", timeStyle: "short" } : { dateStyle: "medium" }).format(
    new Date(value),
  );
}

export function timeAgo(value: string | Date) {
  const seconds = Math.max(0, (Date.now() - new Date(value).getTime()) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d`;
  return formatDate(value);
}
