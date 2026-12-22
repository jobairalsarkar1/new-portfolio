"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import axios from "axios";
import useSWR, { mutate } from "swr";
import ProjectForm, { type ProjectFormValues } from "../../../_components/ProjectForm";
import { Notice, PageHeader, Skeleton, errorText } from "../../../_components/ui";

type Project = {
  name: string;
  coverImage: string;
  heroImage?: string | null;
  link?: string | null;
  gitLink?: string | null;
  canContact: boolean;
  description: string;
  priority: number;
  skills: { id: string }[];
};

function toForm(project: Project): ProjectFormValues {
  return {
    name: project.name || "",
    coverImage: project.coverImage || "",
    heroImage: project.heroImage || "",
    link: project.link || "",
    gitLink: project.gitLink || "",
    canContact: project.canContact || false,
    description: project.description || "",
    priority: project.priority || 0,
    skillIds: project.skills?.map((skill) => skill.id) || [],
  };
}

export default function EditProjectPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [error, setError] = useState("");
  // Always fetch fresh, so the form never starts from an old copy.
  const { data, error: loadError } = useSWR<{ success: boolean; data: Project }>(id ? `/api/projects/${id}` : null, {
    revalidateOnMount: true,
    keepPreviousData: false,
    dedupingInterval: 0,
  });
  const project = data?.data;

  return (
    <>
      <PageHeader eyebrow="Projects" title={project ? `Edit ${project.name}` : "Edit project"} />
      {loadError && <Notice tone="danger">Couldn&rsquo;t load this project.</Notice>}
      {!project && !loadError && (
        <div className="d-card" style={{ display: "grid", gap: 12 }}>
          <Skeleton width="30%" />
          <Skeleton height={38} />
          <Skeleton height={38} />
          <Skeleton height={38} width="60%" />
        </div>
      )}
      {project && (
        <ProjectForm
          key={id}
          initial={toForm(project)}
          submitLabel="Save changes"
          error={error}
          onSubmit={async (values) => {
            setError("");
            try {
              const { data: result } = await axios.put(`/api/projects/${id}`, values);
              if (!result.success) throw new Error(result.error);
              await Promise.all([mutate("/api/dashboard/projects"), mutate(`/api/projects/${id}`)]);
              router.push("/jas-dashboard/projects");
            } catch (err) {
              setError(errorText(err, "Couldn't save the project. Check the fields and try again."));
            }
          }}
        />
      )}
    </>
  );
}
