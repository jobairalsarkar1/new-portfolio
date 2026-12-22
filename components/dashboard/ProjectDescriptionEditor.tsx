"use client";

import { useMemo, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import {
  FiBold,
  FiEye,
  FiEdit3,
  FiLink,
  FiList,
  FiMaximize2,
  FiType,
} from "react-icons/fi";

type EditorMode = "write" | "preview" | "split";

type ProjectDescriptionEditorProps = {
  value: string;
  onChange: (value: string) => void;
};

const caseStudyTemplate = `## Overview
What the project is, who it was built for, and the problem it solves.

## My Role
What you owned across frontend, backend, architecture, integrations, or deployment.

## Key Features
- Feature one
- Feature two
- Feature three

## Tech Stack
- Frontend:
- Backend:
- Database:
- Integrations:

## Outcome
What changed after the project was built. Keep this practical and specific.`;

const featureListTemplate = `## Key Features
- 
- 
- `;

const techStackTemplate = `## Tech Stack
- Frontend:
- Backend:
- Database:
- Integrations:
- Deployment:`;

function getWordCount(value: string) {
  return value.trim() ? value.trim().split(/\s+/).length : 0;
}

export default function ProjectDescriptionEditor({
  value,
  onChange,
}: ProjectDescriptionEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [mode, setMode] = useState<EditorMode>("split");
  const stats = useMemo(
    () => ({
      words: getWordCount(value),
      chars: value.length,
    }),
    [value],
  );

  const focusTextarea = () => {
    window.requestAnimationFrame(() => textareaRef.current?.focus());
  };

  const replaceSelection = (
    getNextValue: (selected: string) => {
      text: string;
      cursorOffset?: number;
    },
  ) => {
    const textarea = textareaRef.current;

    if (!textarea) {
      return;
    }

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = value.slice(start, end);
    const next = getNextValue(selected);
    const nextValue = value.slice(0, start) + next.text + value.slice(end);
    const cursorPosition = start + (next.cursorOffset ?? next.text.length);

    onChange(nextValue);
    window.requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(cursorPosition, cursorPosition);
    });
  };

  const insertBlock = (block: string) => {
    const separator = value.trim() ? "\n\n" : "";
    onChange(`${value}${separator}${block}`);
    focusTextarea();
  };

  const insertHeading = () => {
    replaceSelection((selected) => ({
      text: `## ${selected || "Section title"}`,
      cursorOffset: selected ? undefined : 3,
    }));
  };

  const insertBold = () => {
    replaceSelection((selected) => ({
      text: `**${selected || "important text"}**`,
      cursorOffset: selected ? undefined : 2,
    }));
  };

  const insertList = () => {
    replaceSelection((selected) => {
      if (!selected) {
        return { text: "- ", cursorOffset: 2 };
      }

      return {
        text: selected
          .split("\n")
          .map((line) => `- ${line}`)
          .join("\n"),
      };
    });
  };

  const insertLink = () => {
    replaceSelection((selected) => ({
      text: `[${selected || "link text"}](https://example.com)`,
      cursorOffset: selected ? undefined : 1,
    }));
  };

  const modeButton = (value: EditorMode, label: string, Icon: typeof FiEdit3) => (
    <button
      type="button"
      onClick={() => setMode(value)}
      className="d-btn d-btn-sm"
      aria-pressed={mode === value}
      style={mode === value ? { background: "var(--d-accent-soft)", borderColor: "transparent", color: "var(--d-accent-ink)" } : undefined}
    >
      <Icon size={14} />
      {label}
    </button>
  );

  const tool = (onClick: () => void, label: string, Icon?: typeof FiEdit3) => (
    <button type="button" onClick={onClick} className="d-btn d-btn-sm d-btn-ghost">
      {Icon && <Icon size={14} />}
      {label}
    </button>
  );

  return (
    <section className="d-card" style={{ padding: 0, overflow: "hidden" }}>
      <div className="d-card-head" style={{ padding: "16px 20px", margin: 0, flexWrap: "wrap", borderBottom: "1px solid var(--d-line)" }}>
        <div>
          <h2 className="d-h2">Description</h2>
          <p className="d-small d-muted" style={{ margin: "2px 0 0" }}>
            Written in Markdown, shown as the project&rsquo;s case study page.
          </p>
        </div>
        <div style={{ display: "flex", gap: 6 }}>
          {modeButton("write", "Write", FiEdit3)}
          {modeButton("split", "Split", FiMaximize2)}
          {modeButton("preview", "Preview", FiEye)}
        </div>
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 2, padding: "8px 12px", borderBottom: "1px solid var(--d-line)" }}>
        {tool(insertHeading, "Heading", FiType)}
        {tool(insertBold, "Bold", FiBold)}
        {tool(insertList, "List", FiList)}
        {tool(insertLink, "Link", FiLink)}
        <span style={{ width: 1, background: "var(--d-line)", margin: "4px 6px" }} />
        {tool(() => insertBlock(caseStudyTemplate), "Case study template")}
        {tool(() => insertBlock(featureListTemplate), "Feature section")}
        {tool(() => insertBlock(techStackTemplate), "Tech section")}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: mode === "split" ? "repeat(auto-fit, minmax(320px, 1fr))" : "1fr", minHeight: 460 }}>
        {mode !== "preview" && (
          <textarea
            ref={textareaRef}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            placeholder="Start with what it is, what you built, the stack, and the outcome."
            aria-label="Project description"
            className="d-textarea"
            style={{ minHeight: 460, border: 0, borderRadius: 0, boxShadow: "none", background: "var(--d-raised)", padding: 20, fontSize: 15 }}
          />
        )}

        {mode !== "write" && (
          <div style={{ padding: 20, borderLeft: mode === "split" ? "1px solid var(--d-line)" : undefined, background: "var(--d-bg)" }}>
            {value.trim() ? (
              <article className="d-prose">
                <ReactMarkdown
                  components={{
                    a: ({ children, href }) => (
                      <a href={href} target="_blank" rel="noreferrer">
                        {children}
                      </a>
                    ),
                  }}
                >
                  {value}
                </ReactMarkdown>
              </article>
            ) : (
              <div className="d-empty">
                <strong>Preview shows here</strong>
                Use the case study template for a clean starting point.
              </div>
            )}
          </div>
        )}
      </div>

      <div className="d-small d-subtle" style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 8, padding: "10px 20px", borderTop: "1px solid var(--d-line)" }}>
        <span>
          {stats.words} words · {stats.chars} characters
        </span>
        <span>Suggested sections: overview, role, features, stack, outcome.</span>
      </div>
    </section>
  );
}
