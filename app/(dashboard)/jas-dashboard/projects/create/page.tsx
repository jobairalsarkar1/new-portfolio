"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import { mutate } from "swr";
import ProjectForm, { emptyProject } from "../../_components/ProjectForm";
import { PageHeader, errorText } from "../../_components/ui";

export default function CreateProjectPage() {
  const router = useRouter();
  const [error, setError] = useState("");

  return (
    <>
      <PageHeader eyebrow="Projects" title="Add a project" description="It appears in the Work list on your site as soon as it's saved." />
      <ProjectForm
        initial={emptyProject}
        submitLabel="Add project"
        error={error}
        onSubmit={async (values) => {
          setError("");
          try {
            const { data } = await axios.post("/api/projects", values);
            if (!data.success) throw new Error(data.error);
            await mutate("/api/dashboard/projects");
            router.push("/jas-dashboard/projects");
          } catch (err) {
            setError(errorText(err, "Couldn't add the project. Check the fields and try again."));
          }
        }}
      />
    </>
  );
}
