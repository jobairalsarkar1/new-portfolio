"use client";

import { useRef, useState, type FormEvent } from "react";
import axios from "axios";
import useSWR from "swr";
import { FiEdit2, FiEye, FiEyeOff, FiKey, FiPrinter, FiSlash, FiTrash2, FiUpload } from "react-icons/fi";
import { ConfirmDialog, Empty, Modal, Notice, PageHeader, Skeleton, errorText } from "../_components/ui";

type PrintFile = { id: string; name: string; fileName: string; size: number; hidden: boolean; photo: boolean };
type Overview = { files: PrintFile[]; codesLeft: number; openSessions: number };
type Confirm = { title: string; description: string; label: string; action: () => Promise<void> };

const MAX_BYTES = 10 * 1024 * 1024;

function formatSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function PrintBoxPage() {
  const { data, mutate, isLoading } = useSWR<Overview>("/api/print");
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState<{ tone: "neutral" | "danger" | "ok"; text: string } | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [card, setCard] = useState<string[] | null>(null);
  const [fileCode, setFileCode] = useState<{ name: string; code: string } | null>(null);
  const [uploadName, setUploadName] = useState("");
  const [uploadHidden, setUploadHidden] = useState(false);
  const [renaming, setRenaming] = useState<{ file: PrintFile; name: string } | null>(null);
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const input = useRef<HTMLInputElement>(null);

  const files = data?.files ?? [];

  const upload = async (file: File) => {
    if (file.size > MAX_BYTES) {
      setMessage({ tone: "danger", text: "Files can be up to 10 MB on Cloudinary's free plan." });
      return;
    }
    setBusy("upload");
    setMessage(null);
    setProgress(0);
    try {
      const signed = (await axios.post("/api/print/sign")).data as { url: string; fields: Record<string, string> };
      const form = new FormData();
      Object.entries(signed.fields).forEach(([key, value]) => form.append(key, String(value)));
      form.append("file", file);
      const uploaded = (
        await axios.post(signed.url, form, {
          onUploadProgress: (event) => setProgress(event.total ? Math.round((event.loaded / event.total) * 100) : null),
        })
      ).data as { public_id: string; resource_type: string };
      await axios.post("/api/print/files", {
        publicId: uploaded.public_id,
        resourceType: uploaded.resource_type,
        name: uploadName.trim() || undefined,
        fileName: file.name,
        hidden: uploadHidden,
      });
      setUploadName("");
      setUploadHidden(false);
      setMessage({ tone: "ok", text: `${file.name} added.` });
      await mutate();
    } catch (error) {
      setMessage({ tone: "danger", text: errorText(error, "Upload failed. Try again.") });
    } finally {
      setBusy("");
      setProgress(null);
      if (input.current) input.current.value = "";
    }
  };

  const run = async (key: string, action: () => Promise<unknown>, failure: string) => {
    setBusy(key);
    setMessage(null);
    try {
      await action();
      await mutate();
      return true;
    } catch (error) {
      setMessage({ tone: "danger", text: errorText(error, failure) });
      return false;
    } finally {
      setBusy("");
    }
  };

  const saveName = async (event: FormEvent) => {
    event.preventDefault();
    if (!renaming) return;
    const name = renaming.name.trim();
    if (!name || name === renaming.file.name) return setRenaming(null);
    const ok = await run(`rename-${renaming.file.id}`, () => axios.patch(`/api/print/files/${renaming.file.id}`, { name }), "Couldn't rename the file.");
    if (ok) setRenaming(null);
  };

  const toggleHidden = (file: PrintFile) =>
    run(`hide-${file.id}`, () => axios.patch(`/api/print/files/${file.id}`, { hidden: !file.hidden }), "Couldn't change the file.");

  const makeFileCode = (file: PrintFile) =>
    run(
      `code-${file.id}`,
      async () => {
        const { code } = (await axios.post(`/api/print/files/${file.id}/code`)).data as { code: string };
        setFileCode({ name: file.name, code });
      },
      "Couldn't make a code.",
    );

  const makeCard = async () => {
    await run(
      "card",
      async () => {
        const { codes } = (await axios.post("/api/print/card")).data as { codes: string[] };
        setCard(codes);
      },
      "Couldn't make a new card.",
    );
  };

  const askNewCard = () => {
    if ((data?.codesLeft ?? 0) === 0) return void makeCard();
    setConfirm({
      title: "Make a new card?",
      description: `The ${data?.codesLeft} unused codes on your current card stop working.`,
      label: "Make new card",
      action: makeCard,
    });
  };

  const askCancelAll = () =>
    setConfirm({
      title: "Cancel every code?",
      description: "Every unused code stops working, including hidden file codes, and any open shop session is closed.",
      label: "Cancel all codes",
      action: async () => {
        const ok = await run("cancel", () => axios.post("/api/print/cancel"), "Couldn't cancel the codes.");
        if (ok) {
          setCard(null);
          setFileCode(null);
          setMessage({ tone: "ok", text: "All codes cancelled. Make a new card when you need one." });
        }
      },
    });

  const askDelete = (file: PrintFile) =>
    setConfirm({
      title: `Delete ${file.name}?`,
      description: "It's removed from Cloudinary too. This can't be undone.",
      label: "Delete file",
      action: async () => {
        await run(`delete-${file.id}`, () => axios.delete(`/api/print/files/${file.id}`), "Couldn't delete the file.");
      },
    });

  return (
    <>
      <PageHeader
        title="Print box"
        description={
          <>
            Files kept privately on Cloudinary. At a shop, open <span className="d-mono">jobairalsarkar.com/print</span> and type a
            code from your card. Each code works once, and the page locks after 10 minutes.
          </>
        }
        actions={data?.openSessions ? <span className="d-badge d-badge-warn">Open at a shop right now</span> : undefined}
      />

      {message && <Notice tone={message.tone}>{message.text}</Notice>}

      <section className="d-card" style={{ marginBottom: 16 }}>
        <div className="d-card-head">
          <h2 className="d-h2">Files</h2>
          <span className="d-small d-subtle">{data ? `${files.length} ${files.length === 1 ? "file" : "files"}` : ""}</span>
        </div>

        {isLoading &&
          [0, 1].map((i) => (
            <div key={i} className="d-row" style={{ display: "grid", gap: 6 }}>
              <Skeleton width="40%" />
              <Skeleton width="25%" height={12} />
            </div>
          ))}
        {data && files.length === 0 && <Empty title="No files yet">Add your first one below.</Empty>}

        {files.map((file) => (
          <div key={file.id} className="d-row" style={{ alignItems: "center", flexWrap: "wrap" }}>
            <div style={{ minWidth: 0, flex: "1 1 220px" }}>
              <p style={{ margin: 0, fontWeight: 500, fontSize: 14 }}>{file.name}</p>
              <p className="d-truncate d-small d-subtle" style={{ margin: 0 }}>
                {file.fileName} · {formatSize(file.size)} · {file.photo ? "downloads" : "opens to print"}
              </p>
            </div>
            {file.hidden ? (
              <span className="d-badge d-badge-warn">Hidden, needs its own code</span>
            ) : (
              <span className="d-badge">Shows with any card code</span>
            )}
            <div className="d-actions" style={{ flexWrap: "wrap" }}>
              {file.hidden && (
                <button className="d-btn d-btn-sm" onClick={() => makeFileCode(file)} disabled={busy === `code-${file.id}`}>
                  <FiKey size={14} />
                  Make code
                </button>
              )}
              <button
                className="d-btn d-icon-btn"
                onClick={() => toggleHidden(file)}
                disabled={busy === `hide-${file.id}`}
                aria-label={file.hidden ? `Show ${file.name} with card codes` : `Hide ${file.name}`}
                title={file.hidden ? "Show with card codes" : "Hide"}
              >
                {file.hidden ? <FiEye size={16} /> : <FiEyeOff size={16} />}
              </button>
              <button className="d-btn d-icon-btn" onClick={() => setRenaming({ file, name: file.name })} aria-label={`Rename ${file.name}`} title="Rename">
                <FiEdit2 size={16} />
              </button>
              <button
                className="d-btn d-icon-btn d-danger"
                onClick={() => askDelete(file)}
                disabled={busy === `delete-${file.id}`}
                aria-label={`Delete ${file.name}`}
                title="Delete"
              >
                <FiTrash2 size={16} />
              </button>
            </div>
          </div>
        ))}

        {fileCode && (
          <div className="d-notice" style={{ marginTop: 14, marginBottom: 0, background: "var(--d-warn-soft)" }}>
            Code for <strong>{fileCode.name}</strong>:{" "}
            <span className="d-mono" style={{ fontSize: 20, letterSpacing: "0.15em", fontWeight: 600 }}>
              {fileCode.code}
            </span>
            <p className="d-small" style={{ margin: "4px 0 0" }}>
              Write it down now. It works once and isn&rsquo;t shown again.
            </p>
          </div>
        )}
      </section>

      <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", alignItems: "start" }}>
        <section className="d-card">
          <h2 className="d-h2" style={{ marginBottom: 14 }}>
            Add a file
          </h2>
          <div style={{ display: "grid", gap: 12 }}>
            <div>
              <label className="d-label" htmlFor="pb-name">Name shown at the shop</label>
              <input id="pb-name" className="d-input" value={uploadName} onChange={(e) => setUploadName(e.target.value)} placeholder="SSC certificate" />
              <p className="d-hint">Optional. Leave it empty to use the file name.</p>
            </div>
            <label className="d-check">
              <input type="checkbox" checked={uploadHidden} onChange={(e) => setUploadHidden(e.target.checked)} />
              Hidden: only opens with a code made for this file
            </label>
            <div>
              <button className="d-btn d-btn-primary" onClick={() => input.current?.click()} disabled={busy === "upload"}>
                <FiUpload size={16} />
                {busy === "upload" ? (progress !== null ? `Uploading ${progress}%` : "Uploading…") : "Choose file"}
              </button>
              <input
                ref={input}
                type="file"
                hidden
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) upload(file);
                }}
              />
            </div>
            <p className="d-hint" style={{ margin: 0 }}>
              PDFs open ready to print. Photos download for the shop&rsquo;s photo software. Up to 10 MB each.
            </p>
          </div>
        </section>

        <section className="d-card">
          <div className="d-card-head">
            <h2 className="d-h2">Wallet card</h2>
            {data && <span className={data.codesLeft ? "d-badge d-badge-accent" : "d-badge"}>{data.codesLeft} of 10 codes left</span>}
          </div>
          <p className="d-small d-muted" style={{ margin: "0 0 14px" }}>
            Print a card of 10 one-time codes and keep it in your wallet. If you lose it, cancel every code here.
          </p>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button className="d-btn d-btn-primary" onClick={askNewCard} disabled={busy === "card"}>
              <FiKey size={16} />
              {busy === "card" ? "Making…" : "Make a new card"}
            </button>
            <button className="d-btn d-btn-danger" onClick={askCancelAll} disabled={busy === "cancel"}>
              <FiSlash size={16} />
              Cancel all codes
            </button>
          </div>
        </section>
      </div>

      {card && (
        <section className="d-card" style={{ marginTop: 16 }}>
          <div id="print-card" style={{ width: "fit-content", background: "#fff", color: "#141413", border: "2px dashed #9a978f", borderRadius: 12, padding: 24 }}>
            <p style={{ margin: 0, fontWeight: 700, fontSize: 18 }}>jobairalsarkar.com/print</p>
            <p style={{ margin: "2px 0 16px", fontSize: 13, color: "#57554f" }}>Cross out each code after use</p>
            <ol
              className="d-mono"
              style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gridTemplateColumns: "repeat(2, auto)", gap: "8px 40px", fontSize: 20 }}
            >
              {card.map((code, index) => (
                <li key={code}>
                  <span style={{ display: "inline-block", width: 24, fontSize: 13, color: "#7a776f" }}>{index + 1}</span>
                  {code}
                </li>
              ))}
            </ol>
            <div className="no-print" style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 20 }}>
              <button className="d-btn" style={{ background: "#141413", color: "#fff", borderColor: "#141413" }} onClick={() => window.print()}>
                <FiPrinter size={16} />
                Print card
              </button>
              <span style={{ fontSize: 12, color: "#57554f" }}>These codes aren&rsquo;t shown again after you leave this page.</span>
            </div>
          </div>
        </section>
      )}

      {renaming && (
        <Modal title="Rename file" description="This is the name shown at the shop." onClose={() => setRenaming(null)}>
          <form onSubmit={saveName}>
            <input className="d-input" value={renaming.name} onChange={(e) => setRenaming({ ...renaming, name: e.target.value })} autoFocus aria-label="File name" />
            <div className="d-modal-foot">
              <button type="button" className="d-btn" onClick={() => setRenaming(null)}>
                Cancel
              </button>
              <button type="submit" className="d-btn d-btn-primary" disabled={busy.startsWith("rename")}>
                Save
              </button>
            </div>
          </form>
        </Modal>
      )}

      {confirm && (
        <ConfirmDialog
          title={confirm.title}
          description={confirm.description}
          confirmLabel={confirm.label}
          busy={Boolean(busy)}
          onConfirm={async () => {
            await confirm.action();
            setConfirm(null);
          }}
          onClose={() => setConfirm(null)}
        />
      )}
    </>
  );
}
