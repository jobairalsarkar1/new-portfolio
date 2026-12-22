"use client";

import { useRef, useState } from "react";
import axios from "axios";
import useSWR from "swr";
import { FaPrint, FaUpload, FaTrash, FaEye, FaEyeSlash, FaKey, FaBan } from "react-icons/fa";

type PrintFile = {
  id: string;
  name: string;
  fileName: string;
  size: number;
  hidden: boolean;
  photo: boolean;
};

type Overview = { files: PrintFile[]; codesLeft: number; openSessions: number };

const MAX_BYTES = 10 * 1024 * 1024;
const fetcher = (url: string) => axios.get(url).then((res) => res.data);

function formatSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function errorText(error: unknown, fallback: string) {
  if (!axios.isAxiosError(error)) return fallback;
  // Our API sends { error: "text" }; Cloudinary sends { error: { message } }.
  const detail = error.response?.data?.error;
  if (typeof detail === "string") return detail;
  return typeof detail?.message === "string" ? detail.message : fallback;
}

export default function PrintBoxPage() {
  const { data, mutate, isLoading } = useSWR<Overview>("/api/print", fetcher);
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");
  const [progress, setProgress] = useState<number | null>(null);
  const [card, setCard] = useState<string[] | null>(null);
  const [fileCode, setFileCode] = useState<{ name: string; code: string } | null>(null);
  const [uploadName, setUploadName] = useState("");
  const [uploadHidden, setUploadHidden] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const files = data?.files ?? [];

  const upload = async (file: File) => {
    if (file.size > MAX_BYTES) {
      setMessage("Files can be up to 10 MB on Cloudinary's free plan.");
      return;
    }
    setBusy("upload");
    setMessage("");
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
      setMessage(`${file.name} added.`);
      await mutate();
    } catch (error) {
      setMessage(errorText(error, "Upload failed. Try again."));
    } finally {
      setBusy("");
      setProgress(null);
      if (input.current) input.current.value = "";
    }
  };

  const run = async (key: string, action: () => Promise<void>, failure: string) => {
    setBusy(key);
    setMessage("");
    try {
      await action();
      await mutate();
    } catch (error) {
      setMessage(errorText(error, failure));
    } finally {
      setBusy("");
    }
  };

  const rename = (file: PrintFile) => {
    const name = window.prompt("Name shown at the shop", file.name);
    if (!name || name.trim() === file.name) return;
    run(`rename-${file.id}`, () => axios.patch(`/api/print/files/${file.id}`, { name }).then(() => undefined), "Couldn't rename the file.");
  };

  const toggleHidden = (file: PrintFile) =>
    run(
      `hide-${file.id}`,
      () => axios.patch(`/api/print/files/${file.id}`, { hidden: !file.hidden }).then(() => undefined),
      "Couldn't change the file.",
    );

  const remove = (file: PrintFile) => {
    if (!window.confirm(`Delete ${file.name}? It's removed from Cloudinary too and can't be undone.`)) return;
    run(`delete-${file.id}`, () => axios.delete(`/api/print/files/${file.id}`).then(() => undefined), "Couldn't delete the file.");
  };

  const makeFileCode = (file: PrintFile) =>
    run(
      `code-${file.id}`,
      async () => {
        const { code } = (await axios.post(`/api/print/files/${file.id}/code`)).data as { code: string };
        setFileCode({ name: file.name, code });
      },
      "Couldn't make a code.",
    );

  const newCard = () => {
    if ((data?.codesLeft ?? 0) > 0 && !window.confirm("Make a new card? The unused codes on your current card stop working.")) return;
    run(
      "card",
      async () => {
        const { codes } = (await axios.post("/api/print/card")).data as { codes: string[] };
        setCard(codes);
      },
      "Couldn't make a new card.",
    );
  };

  const cancelAll = () => {
    if (!window.confirm("Cancel every unused code, including hidden file codes, and close any open shop session?")) return;
    run(
      "cancel",
      async () => {
        await axios.post("/api/print/cancel");
        setCard(null);
        setFileCode(null);
        setMessage("All codes cancelled. Make a new card when you need one.");
      },
      "Couldn't cancel the codes.",
    );
  };

  return (
    <div className="min-h-screen p-6 text-white">
      <style>{`
        @media print {
          body * { visibility: hidden !important; }
          #print-card, #print-card * { visibility: visible !important; }
          #print-card { position: fixed; left: 16mm; top: 16mm; color: #000 !important; background: #fff !important; border: 1.5px dashed #000 !important; }
          #print-card .no-print { display: none !important; }
        }
      `}</style>

      <div className="mb-8">
        <p className="mb-2 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-blue-300">
          <FaPrint />
          Print box
        </p>
        <h1 className="text-2xl font-bold">Files to print at a shop</h1>
        <p className="mt-2 max-w-2xl text-sm text-gray-400">
          Files are stored privately on Cloudinary. At a shop, open jobairalsarkar.com/print and type a code from
          your card. Each code works once, and the page locks after 10 minutes.
        </p>
      </div>

      {message && (
        <div className="mb-6 rounded-xl border border-gray-700 bg-black/30 p-4 text-sm text-gray-200" role="status">
          {message}
        </div>
      )}

      <section className="mb-8 rounded-xl border border-gray-700 bg-black/30 p-5">
        <h2 className="mb-4 text-lg font-semibold">Add a file</h2>
        <div className="flex flex-col gap-3 md:flex-row md:items-end">
          <label className="flex-1 text-sm text-gray-300">
            Name shown at the shop (optional)
            <input
              value={uploadName}
              onChange={(event) => setUploadName(event.target.value)}
              placeholder="SSC certificate"
              className="mt-1 w-full rounded-lg border border-gray-700 bg-gray-900 px-3 py-2 text-white"
            />
          </label>
          <label className="flex items-center gap-2 text-sm text-gray-300">
            <input type="checkbox" checked={uploadHidden} onChange={(event) => setUploadHidden(event.target.checked)} />
            Hidden (needs its own code)
          </label>
          <button
            onClick={() => input.current?.click()}
            disabled={busy === "upload"}
            className="flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 font-semibold hover:bg-blue-500 disabled:opacity-60"
          >
            <FaUpload />
            {busy === "upload" ? (progress !== null ? `Uploading ${progress}%` : "Uploading…") : "Choose file"}
          </button>
          <input
            ref={input}
            type="file"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) upload(file);
            }}
          />
        </div>
        <p className="mt-3 text-xs text-gray-500">PDFs open ready to print. Photos download for the shop&rsquo;s photo software. Up to 10 MB each.</p>
      </section>

      <section className="mb-8 rounded-xl border border-gray-700 bg-black/30 p-5">
        <h2 className="mb-4 text-lg font-semibold">Your files</h2>
        {isLoading && <p className="text-sm text-gray-400">Loading…</p>}
        {!isLoading && files.length === 0 && <p className="text-sm text-gray-400">No files yet. Add your first one above.</p>}
        <ul className="divide-y divide-gray-800">
          {files.map((file) => (
            <li key={file.id} className="flex flex-col gap-3 py-3 md:flex-row md:items-center">
              <div className="min-w-0 flex-1">
                <button onClick={() => rename(file)} className="text-left font-semibold hover:underline">
                  {file.name}
                </button>
                <p className="truncate text-xs text-gray-400">
                  {file.fileName}, {formatSize(file.size)}
                </p>
              </div>
              <span
                className={`w-fit rounded-md px-2 py-1 text-xs ${file.hidden ? "bg-amber-500/15 text-amber-300" : "bg-gray-700/60 text-gray-300"}`}
              >
                {file.hidden ? "Hidden, needs its own code" : "Shows with any card code"}
              </span>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => toggleHidden(file)}
                  disabled={busy === `hide-${file.id}`}
                  className="flex items-center gap-2 rounded-lg border border-gray-700 px-3 py-1.5 text-sm hover:border-gray-500"
                >
                  {file.hidden ? <FaEye /> : <FaEyeSlash />}
                  {file.hidden ? "Show on card" : "Hide"}
                </button>
                {file.hidden && (
                  <button
                    onClick={() => makeFileCode(file)}
                    disabled={busy === `code-${file.id}`}
                    className="flex items-center gap-2 rounded-lg border border-gray-700 px-3 py-1.5 text-sm hover:border-gray-500"
                  >
                    <FaKey />
                    Make code
                  </button>
                )}
                <button
                  onClick={() => remove(file)}
                  disabled={busy === `delete-${file.id}`}
                  className="flex items-center gap-2 rounded-lg border border-red-500/40 px-3 py-1.5 text-sm text-red-300 hover:border-red-400"
                >
                  <FaTrash />
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
        {fileCode && (
          <div className="mt-4 rounded-lg border border-amber-500/40 bg-amber-500/10 p-4 text-sm">
            Code for <strong>{fileCode.name}</strong>:{" "}
            <span className="font-mono text-xl tracking-widest text-white">{fileCode.code}</span>
            <p className="mt-1 text-xs text-amber-200/80">Write it down now. It works once and isn&rsquo;t shown again.</p>
          </div>
        )}
      </section>

      <section className="rounded-xl border border-gray-700 bg-black/30 p-5">
        <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-lg font-semibold">Wallet card</h2>
            <p className="text-sm text-gray-400">
              {data ? `${data.codesLeft} of 10 card codes left.` : " "}
              {data?.openSessions ? " A shop computer has the box open right now." : ""}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={cancelAll}
              disabled={busy === "cancel"}
              className="flex items-center gap-2 rounded-lg border border-red-500/40 px-4 py-2 text-sm text-red-300 hover:border-red-400"
            >
              <FaBan />
              Cancel all codes
            </button>
            <button
              onClick={newCard}
              disabled={busy === "card"}
              className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold hover:bg-blue-500 disabled:opacity-60"
            >
              <FaKey />
              Make a new card
            </button>
          </div>
        </div>

        {card && (
          <div id="print-card" className="w-fit rounded-xl border-2 border-dashed border-gray-500 bg-white p-6 text-black">
            <p className="text-lg font-bold">jobairalsarkar.com/print</p>
            <p className="mb-4 text-sm text-gray-600">Cross out each code after use</p>
            <ol className="grid grid-cols-2 gap-x-10 gap-y-2 font-mono text-xl">
              {card.map((code, index) => (
                <li key={code}>
                  <span className="mr-2 inline-block w-6 text-sm text-gray-500">{index + 1}</span>
                  {code}
                </li>
              ))}
            </ol>
            <div className="no-print mt-5 flex items-center gap-3">
              <button
                onClick={() => window.print()}
                className="flex items-center gap-2 rounded-lg bg-black px-4 py-2 text-sm font-semibold text-white"
              >
                <FaPrint />
                Print card
              </button>
              <span className="text-xs text-gray-600">These codes aren&rsquo;t shown again after you leave this page.</span>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
