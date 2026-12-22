"use client";

import { useState } from "react";
import Link from "next/link";
import axios from "axios";
import useSWR from "swr";
import ReactMarkdown from "react-markdown";
import { FiEdit2, FiExternalLink, FiEye, FiPlus, FiTrash2 } from "react-icons/fi";
import { ConfirmDialog, Empty, Modal, Notice, PageHeader, Skeleton, SkeletonRows, errorText, formatDate } from "../_components/ui";

type ProjectRow = {
  id: string;
  name: string;
  slug: string;
  coverImage: string;
  heroImage: string | null;
  link: string | null;
  gitLink: string | null;
  priority: number;
  updatedAt: string;
  _count: { skills: number };
};

type ProjectDetail = {
  name: string;
  description: string;
  link?: string;
  gitLink?: string;
  skills: { id: string; name: string }[];
};

function ProjectPreview({ id, onClose }: { id: string; onClose: () => void }) {
  const { data, error } = useSWR<{ data: ProjectDetail }>(`/api/projects/${id}`);
  const project = data?.data;

  return (
    <Modal title={project?.name ?? "Project"} onClose={onClose} wide>
      {error && <Notice tone="danger">Couldn&rsquo;t load this project.</Notice>}
      {!project && !error && (
        <div style={{ display: "grid", gap: 10 }}>
          <Skeleton width="60%" />
          <Skeleton />
          <Skeleton width="80%" />
        </div>
      )}
      {project && (
        <>
          {project.skills.length > 0 && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 16 }}>
              {project.skills.map((skill) => (
                <span key={skill.id} className="d-badge">
                  {skill.name}
                </span>
              ))}
            </div>
          )}
          <div className="d-prose">
            <ReactMarkdown>{project.description}</ReactMarkdown>
          </div>
        </>
      )}
      <div className="d-modal-foot">
        <button className="d-btn" onClick={onClose}>
          Close
        </button>
      </div>
    </Modal>
  );
}

export default function ProjectsPage() {
  const { data, error, isLoading, mutate } = useSWR<{ data: ProjectRow[] }>("/api/dashboard/projects");
  const [viewId, setViewId] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<ProjectRow | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [message, setMessage] = useState("");

  const projects = data?.data ?? [];

  const remove = async () => {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await axios.delete(`/api/projects/${toDelete.id}`);
      setMessage(`${toDelete.name} deleted.`);
      setToDelete(null);
      await mutate();
    } catch (err) {
      setMessage(errorText(err, "Couldn't delete the project."));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Projects"
        description={data ? `${projects.length} projects in your Work list. Higher priority shows first; below 55 goes under "Earlier and smaller projects".` : "Your Work list."}
        actions={
          <Link href="/jas-dashboard/projects/create" className="d-btn d-btn-primary">
            <FiPlus size={16} />
            Add project
          </Link>
        }
      />

      {message && <Notice>{message}</Notice>}
      {error && <Notice tone="danger">Couldn&rsquo;t load projects. Refresh to try again.</Notice>}

      <div className="d-table-wrap">
        <table className="d-table d-fit-sm" style={{ minWidth: 640 }}>
          <thead>
            <tr>
              <th>Project</th>
              <th className="d-num">Priority</th>
              <th className="d-num d-hide-sm">Skills</th>
              <th className="d-hide-sm">Updated</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {isLoading && <SkeletonRows cols={3} />}
            {projects.map((project) => (
              <tr key={project.id}>
                <td>
                  <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={project.coverImage} alt="" className="d-thumb d-hide-sm" loading="lazy" />
                    <div style={{ minWidth: 0 }}>
                      <p style={{ margin: 0, fontWeight: 500 }}>{project.name}</p>
                      <p className="d-small d-subtle d-mono d-hide-sm" style={{ margin: 0 }}>
                        /work/{project.slug}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="d-num">
                  <span className={project.priority < 55 ? "d-badge" : "d-badge d-badge-accent"}>{project.priority}</span>
                </td>
                <td className="d-num d-muted d-hide-sm">{project._count.skills}</td>
                <td className="d-muted d-small d-hide-sm">{formatDate(project.updatedAt)}</td>
                <td>
                  <div className="d-actions">
                    <button className="d-btn d-icon-btn d-hide-sm" aria-label={`Preview ${project.name}`} title="Preview" onClick={() => setViewId(project.id)}>
                      <FiEye size={16} />
                    </button>
                    <a
                      className="d-btn d-icon-btn d-hide-sm"
                      href={`/work/${project.slug}`}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`Open ${project.name} on the site`}
                      title="Open on the site"
                    >
                      <FiExternalLink size={16} />
                    </a>
                    <Link
                      className="d-btn d-icon-btn"
                      href={`/jas-dashboard/projects/${project.id}/edit`}
                      aria-label={`Edit ${project.name}`}
                      title="Edit"
                    >
                      <FiEdit2 size={16} />
                    </Link>
                    <button
                      className="d-btn d-icon-btn d-danger"
                      aria-label={`Delete ${project.name}`}
                      title="Delete"
                      onClick={() => setToDelete(project)}
                    >
                      <FiTrash2 size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {data && projects.length === 0 && (
          <Empty title="Add your first project">It appears in the Work list on your site.</Empty>
        )}
      </div>

      {viewId && <ProjectPreview id={viewId} onClose={() => setViewId(null)} />}
      {toDelete && (
        <ConfirmDialog
          title={`Delete ${toDelete.name}?`}
          description="It disappears from your site's Work list. This can't be undone."
          confirmLabel="Delete project"
          busy={deleting}
          onConfirm={remove}
          onClose={() => setToDelete(null)}
        />
      )}
    </>
  );
}
