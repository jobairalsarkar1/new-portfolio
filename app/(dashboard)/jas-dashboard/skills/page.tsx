"use client";

import { useState, type FormEvent } from "react";
import axios from "axios";
import useSWR from "swr";
import { FiPlus, FiTrash2 } from "react-icons/fi";
import { ConfirmDialog, Empty, Modal, Notice, PageHeader, SkeletonRows, errorText } from "../_components/ui";

type Skill = {
  id: string;
  name: string;
  iconUrl: string;
  needsBg: boolean;
  priority: number;
  _count: { projects: number };
};

const emptyForm = { name: "", iconUrl: "", needsBg: false, priority: 0 };

export default function SkillsPage() {
  const { data, error, isLoading, mutate } = useSWR<{ data: Skill[] }>("/api/dashboard/skills");
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [toDelete, setToDelete] = useState<Skill | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [message, setMessage] = useState("");

  const skills = data?.data ?? [];

  const add = async (event: FormEvent) => {
    event.preventDefault();
    if (!form.name.trim() || !form.iconUrl.trim()) return setFormError("Add a name and an icon URL.");
    setSaving(true);
    setFormError("");
    try {
      await axios.post("/api/skills", form);
      setMessage(`${form.name} added.`);
      setForm(emptyForm);
      setAdding(false);
      await mutate();
    } catch (err) {
      setFormError(errorText(err, "Couldn't add the skill."));
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await axios.delete(`/api/skills/${toDelete.id}`);
      setMessage(`${toDelete.name} deleted.`);
      setToDelete(null);
      await mutate();
    } catch (err) {
      setMessage(errorText(err, "Couldn't delete the skill."));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Skills"
        description={data ? `${skills.length} skills. These show as tags on your projects.` : "Tags shown on your projects."}
        actions={
          <button className="d-btn d-btn-primary" onClick={() => setAdding(true)}>
            <FiPlus size={16} />
            Add skill
          </button>
        }
      />

      {message && <Notice>{message}</Notice>}
      {error && <Notice tone="danger">Couldn&rsquo;t load skills. Refresh to try again.</Notice>}

      <div className="d-table-wrap">
        <table className="d-table" style={{ minWidth: 520 }}>
          <thead>
            <tr>
              <th>Skill</th>
              <th className="d-num">Priority</th>
              <th className="d-num">Used in</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {isLoading && <SkeletonRows cols={4} rows={8} />}
            {skills.map((skill) => (
              <tr key={skill.id}>
                <td>
                  <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    <span className="d-skill-icon" data-bg={skill.needsBg}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={skill.iconUrl} alt="" width={18} height={18} loading="lazy" />
                    </span>
                    <span style={{ fontWeight: 500 }}>{skill.name}</span>
                    {skill.needsBg && <span className="d-badge">White background</span>}
                  </div>
                </td>
                <td className="d-num d-muted">{skill.priority}</td>
                <td className="d-num d-muted">
                  {skill._count.projects} {skill._count.projects === 1 ? "project" : "projects"}
                </td>
                <td>
                  <div className="d-actions">
                    <button
                      className="d-btn d-icon-btn d-danger"
                      aria-label={`Delete ${skill.name}`}
                      title="Delete"
                      onClick={() => setToDelete(skill)}
                    >
                      <FiTrash2 size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {data && skills.length === 0 && <Empty title="No skills yet">Add one to tag your projects.</Empty>}
      </div>

      {adding && (
        <Modal title="Add a skill" onClose={() => !saving && setAdding(false)}>
          <form onSubmit={add} style={{ display: "grid", gap: 14 }}>
            {formError && <Notice tone="danger">{formError}</Notice>}
            <div>
              <label className="d-label" htmlFor="s-name">Name</label>
              <input id="s-name" className="d-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="PostgreSQL" autoFocus />
            </div>
            <div>
              <label className="d-label" htmlFor="s-icon">Icon URL</label>
              <input id="s-icon" className="d-input" value={form.iconUrl} onChange={(e) => setForm({ ...form, iconUrl: e.target.value })} placeholder="https://…/postgresql.svg" />
              <p className="d-hint">Upload the icon on the Images page, then paste its link here.</p>
            </div>
            <div>
              <label className="d-label" htmlFor="s-priority">Priority</label>
              <input id="s-priority" className="d-input" type="number" min={0} value={form.priority} onChange={(e) => setForm({ ...form, priority: Number(e.target.value) || 0 })} />
              <p className="d-hint">Higher shows first.</p>
            </div>
            <label className="d-check">
              <input type="checkbox" checked={form.needsBg} onChange={(e) => setForm({ ...form, needsBg: e.target.checked })} />
              Show the icon on a white background (for dark logos)
            </label>
            <div className="d-modal-foot">
              <button type="button" className="d-btn" onClick={() => setAdding(false)} disabled={saving}>
                Cancel
              </button>
              <button type="submit" className="d-btn d-btn-primary" disabled={saving}>
                {saving ? "Adding…" : "Add skill"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {toDelete && (
        <ConfirmDialog
          title={`Delete ${toDelete.name}?`}
          description={
            toDelete._count.projects
              ? `It's used in ${toDelete._count.projects} ${toDelete._count.projects === 1 ? "project" : "projects"} and will be removed from them. This can't be undone.`
              : "This can't be undone."
          }
          confirmLabel="Delete skill"
          busy={deleting}
          onConfirm={remove}
          onClose={() => setToDelete(null)}
        />
      )}
    </>
  );
}
