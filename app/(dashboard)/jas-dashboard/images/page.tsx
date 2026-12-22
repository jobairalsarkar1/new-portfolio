"use client";

import { useState, type FormEvent } from "react";
import axios from "axios";
import useSWR from "swr";
import { FiCheck, FiCopy, FiTrash2, FiUpload } from "react-icons/fi";
import { ConfirmDialog, Empty, Modal, Notice, PageHeader, Skeleton, errorText, formatDate } from "../_components/ui";

type UploadedImage = { id: string; name: string; url: string; createdAt: string };

const MAX_MB = 20;

export default function ImagesPage() {
  const { data, error, isLoading, mutate } = useSWR<{ data: UploadedImage[] }>("/api/images");
  const [uploading, setUploading] = useState(false);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<{ file: File | null; name: string }>({ file: null, name: "" });
  const [formError, setFormError] = useState("");
  const [toDelete, setToDelete] = useState<UploadedImage | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  const images = data?.data ?? [];

  const copy = async (image: UploadedImage) => {
    await navigator.clipboard.writeText(image.url);
    setCopied(image.id);
    setTimeout(() => setCopied((current) => (current === image.id ? null : current)), 1500);
  };

  const upload = async (event: FormEvent) => {
    event.preventDefault();
    if (!form.file || !form.name.trim()) return setFormError("Choose an image and give it a name.");
    if (form.file.size > MAX_MB * 1024 * 1024) return setFormError(`That file is over ${MAX_MB} MB.`);
    setUploading(true);
    setFormError("");
    const body = new FormData();
    body.append("file", form.file);
    body.append("name", form.name.trim());
    try {
      await axios.post("/api/images", body);
      setMessage(`${form.name.trim()} uploaded.`);
      setForm({ file: null, name: "" });
      setOpen(false);
      await mutate();
    } catch (err) {
      setFormError(errorText(err, "Upload failed. Try again."));
    } finally {
      setUploading(false);
    }
  };

  const remove = async () => {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await axios.delete("/api/images", { data: { id: toDelete.id } });
      setMessage(`${toDelete.name} deleted.`);
      setToDelete(null);
      await mutate();
    } catch (err) {
      setMessage(errorText(err, "Couldn't delete the image."));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Images"
        description={data ? `${images.length} images on Cloudinary. Copy a link to use it as a cover or an icon.` : "Images you've uploaded to Cloudinary."}
        actions={
          <button className="d-btn d-btn-primary" onClick={() => setOpen(true)}>
            <FiUpload size={16} />
            Upload image
          </button>
        }
      />

      {message && <Notice>{message}</Notice>}
      {error && <Notice tone="danger">Couldn&rsquo;t load images. Refresh to try again.</Notice>}

      <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fill, minmax(210px, 1fr))" }}>
        {isLoading &&
          Array.from({ length: 8 }, (_, i) => (
            <div key={i} className="d-card" style={{ padding: 10 }}>
              <Skeleton height={120} />
              <div style={{ marginTop: 10 }}>
                <Skeleton width="60%" />
              </div>
            </div>
          ))}
        {images.map((image) => (
          <figure key={image.id} className="d-card" style={{ padding: 10, margin: 0 }}>
            <div style={{ height: 130, borderRadius: 8, background: "var(--d-selected)", display: "grid", placeItems: "center", overflow: "hidden" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={image.url} alt={image.name} loading="lazy" style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain" }} />
            </div>
            <figcaption style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 10 }}>
              <div style={{ minWidth: 0, flex: 1 }}>
                <p className="d-truncate" style={{ margin: 0, fontSize: 14, fontWeight: 500 }} title={image.name}>
                  {image.name}
                </p>
                <p className="d-small d-subtle" style={{ margin: 0 }}>
                  {formatDate(image.createdAt)}
                </p>
              </div>
              <button className="d-btn d-icon-btn" onClick={() => copy(image)} aria-label={`Copy link for ${image.name}`} title="Copy link">
                {copied === image.id ? <FiCheck size={16} style={{ color: "var(--d-ok)" }} /> : <FiCopy size={16} />}
              </button>
              <button className="d-btn d-icon-btn d-danger" onClick={() => setToDelete(image)} aria-label={`Delete ${image.name}`} title="Delete">
                <FiTrash2 size={16} />
              </button>
            </figcaption>
          </figure>
        ))}
      </div>
      {data && images.length === 0 && (
        <div className="d-card">
          <Empty title="No images yet">Upload one to get a link you can use anywhere on the site.</Empty>
        </div>
      )}

      {open && (
        <Modal title="Upload an image" onClose={() => !uploading && setOpen(false)}>
          <form onSubmit={upload} style={{ display: "grid", gap: 14 }}>
            {formError && <Notice tone="danger">{formError}</Notice>}
            <div>
              <label className="d-label" htmlFor="i-name">Name</label>
              <input id="i-name" className="d-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="PostgreSQL icon" autoFocus />
            </div>
            <div>
              <label className="d-label" htmlFor="i-file">Image</label>
              <input
                id="i-file"
                className="d-input"
                style={{ paddingTop: 6 }}
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0] || null;
                  setForm((current) => ({ file, name: current.name || (file ? file.name.replace(/\.[^.]+$/, "") : "") }));
                }}
              />
              <p className="d-hint">
                {form.file ? `${(form.file.size / (1024 * 1024)).toFixed(2)} MB` : `Up to ${MAX_MB} MB.`}
              </p>
            </div>
            <div className="d-modal-foot">
              <button type="button" className="d-btn" onClick={() => setOpen(false)} disabled={uploading}>
                Cancel
              </button>
              <button type="submit" className="d-btn d-btn-primary" disabled={uploading}>
                {uploading ? "Uploading…" : "Upload"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {toDelete && (
        <ConfirmDialog
          title={`Delete ${toDelete.name}?`}
          description="Anything on the site that uses this link will show a broken image. This can't be undone."
          confirmLabel="Delete image"
          busy={deleting}
          onConfirm={remove}
          onClose={() => setToDelete(null)}
        />
      )}
    </>
  );
}
