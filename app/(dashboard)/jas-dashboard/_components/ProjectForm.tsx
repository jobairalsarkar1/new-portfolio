"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import useSWR from "swr";
import ProjectDescriptionEditor from "@/components/dashboard/ProjectDescriptionEditor";
import { Notice, Skeleton } from "./ui";

export type ProjectFormValues = {
  name: string;
  coverImage: string;
  heroImage: string;
  link: string;
  gitLink: string;
  canContact: boolean;
  description: string;
  priority: number;
  skillIds: string[];
};

export const emptyProject: ProjectFormValues = {
  name: "",
  coverImage: "",
  heroImage: "",
  link: "",
  gitLink: "",
  canContact: false,
  description: "",
  priority: 0,
  skillIds: [],
};

type SkillOption = { id: string; name: string };

// Shared by "Add project" and "Edit project", so both pages always match.
export default function ProjectForm({
  initial,
  submitLabel,
  error,
  onSubmit,
}: {
  initial: ProjectFormValues;
  submitLabel: string;
  error?: string;
  onSubmit: (values: ProjectFormValues) => Promise<void>;
}) {
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);
  const { data: skillData } = useSWR<{ data: SkillOption[] }>("/api/dashboard/skills");
  const skills = skillData?.data ?? [];

  const set = <K extends keyof ProjectFormValues>(key: K, value: ProjectFormValues[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  const missing = [
    !form.name.trim() && "a name",
    !form.coverImage.trim() && "a cover image",
    !form.heroImage.trim() && "a hero image",
    !form.description.trim() && "a description",
  ].filter(Boolean);

  const toggleSkill = (id: string) =>
    set("skillIds", form.skillIds.includes(id) ? form.skillIds.filter((s) => s !== id) : [...form.skillIds, id]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (missing.length) return;
    setSaving(true);
    try {
      await onSubmit(form);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} style={{ display: "grid", gap: 20 }}>
      {error && <Notice tone="danger">{error}</Notice>}

      <section className="d-card" style={{ display: "grid", gap: 16 }}>
        <h2 className="d-h2">Basics</h2>
        <div className="d-grid-2">
          <div>
            <label className="d-label" htmlFor="p-name">Name</label>
            <input id="p-name" className="d-input" value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Asgar Ali Hospital HIS & ERP" />
            <p className="d-hint">Also sets the page address, so renaming changes the link.</p>
          </div>
          <div>
            <label className="d-label" htmlFor="p-priority">Priority</label>
            <input
              id="p-priority"
              className="d-input"
              type="number"
              min={0}
              step={1}
              value={form.priority}
              onChange={(e) => set("priority", Number.isNaN(Number(e.target.value)) ? 0 : Number(e.target.value))}
            />
            <p className="d-hint">Higher shows first. Below 55 goes under &ldquo;Earlier and smaller projects&rdquo;.</p>
          </div>
          <div>
            <label className="d-label" htmlFor="p-cover">Cover image URL</label>
            <input id="p-cover" className="d-input" value={form.coverImage} onChange={(e) => set("coverImage", e.target.value)} placeholder="/assets/work/project.png" />
          </div>
          <div>
            <label className="d-label" htmlFor="p-hero">Hero image URL</label>
            <input id="p-hero" className="d-input" value={form.heroImage} onChange={(e) => set("heroImage", e.target.value)} placeholder="/assets/work/project.png" />
          </div>
          <div>
            <label className="d-label" htmlFor="p-link">Live link</label>
            <input id="p-link" className="d-input" value={form.link} onChange={(e) => set("link", e.target.value)} placeholder="https://example.com" />
          </div>
          <div>
            <label className="d-label" htmlFor="p-git">GitHub link</label>
            <input id="p-git" className="d-input" value={form.gitLink} onChange={(e) => set("gitLink", e.target.value)} placeholder="https://github.com/…" />
          </div>
        </div>
        <label className="d-check">
          <input type="checkbox" checked={form.canContact} onChange={(e) => set("canContact", e.target.checked)} />
          Let people contact me about this project
        </label>
      </section>

      <section className="d-card">
        <div className="d-card-head" style={{ marginBottom: 12 }}>
          <h2 className="d-h2">Skills</h2>
          <span className="d-small d-subtle">{form.skillIds.length} selected</span>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {!skillData && [80, 64, 96, 72, 88].map((w, i) => <Skeleton key={i} width={w} height={30} />)}
          {skills.map((skill) => (
            <button
              type="button"
              key={skill.id}
              className="d-chip"
              aria-pressed={form.skillIds.includes(skill.id)}
              onClick={() => toggleSkill(skill.id)}
            >
              {skill.name}
            </button>
          ))}
        </div>
      </section>

      <ProjectDescriptionEditor value={form.description} onChange={(description) => set("description", description)} />

      <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 10, flexWrap: "wrap" }}>
        {missing.length > 0 && <span className="d-small d-subtle">Still needs {missing.join(", ")}.</span>}
        <Link href="/jas-dashboard/projects" className="d-btn">
          Cancel
        </Link>
        <button type="submit" className="d-btn d-btn-primary" disabled={saving || missing.length > 0}>
          {saving ? "Saving…" : submitLabel}
        </button>
      </div>
    </form>
  );
}
