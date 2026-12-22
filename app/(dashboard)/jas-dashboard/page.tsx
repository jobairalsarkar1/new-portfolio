"use client";

import Link from "next/link";
import useSWR from "swr";
import { useSession } from "next-auth/react";
import { FiFileText, FiImage, FiPlus, FiPrinter } from "react-icons/fi";
import { Notice, PageHeader, Skeleton, timeAgo } from "./_components/ui";

type Overview = {
  counts: { projects: number; skills: number; images: number; users: number; messages: number; messagesThisWeek: number };
  recentMessages: { id: string; name: string; email: string; message: string; createdAt: string }[];
  print: { files: number; hidden: number; codesLeft: number; openSessions: number; lastOpened: string | null };
};

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

function Stat({ label, value, note, href, accent }: { label: string; value?: number; note?: string; href: string; accent?: boolean }) {
  return (
    <Link href={href} className="d-stat">
      <p className="d-stat-label">{label}</p>
      <p className="d-stat-value" style={accent && value ? { color: "var(--d-accent)" } : undefined}>
        {value === undefined ? <Skeleton width={44} height={28} /> : value}
      </p>
      <p className="d-stat-note">{note ?? " "}</p>
    </Link>
  );
}

export default function OverviewPage() {
  const { data: session } = useSession();
  const { data, error } = useSWR<Overview>("/api/dashboard/overview", { refreshInterval: 120_000 });
  const firstName = session?.user?.name?.split(" ")[0];
  const today = new Intl.DateTimeFormat("en", { weekday: "long", day: "numeric", month: "long" }).format(new Date());

  return (
    <>
      <PageHeader eyebrow={today} title={firstName ? `${greeting()}, ${firstName}` : greeting()} />

      {error && <Notice tone="danger">Couldn&rsquo;t load the overview. Refresh to try again.</Notice>}

      <div className="d-stats">
        <Stat label="Projects" value={data?.counts.projects} href="/jas-dashboard/projects" note="In the Work list" />
        <Stat label="Skills" value={data?.counts.skills} href="/jas-dashboard/skills" />
        <Stat
          label="Messages this week"
          value={data?.counts.messagesThisWeek}
          note={data ? `${data.counts.messages} in total` : undefined}
          href="/jas-dashboard/messages"
          accent
        />
        <Stat
          label="Print codes left"
          value={data?.print.codesLeft}
          note={data ? `${data.print.files} ${data.print.files === 1 ? "file" : "files"} in the box` : undefined}
          href="/jas-dashboard/print"
        />
      </div>

      <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", alignItems: "start" }}>
        <section className="d-card" style={{ gridColumn: "span 1" }}>
          <div className="d-card-head">
            <h2 className="d-h2">Recent messages</h2>
            <Link href="/jas-dashboard/messages" className="d-link">
              View all
            </Link>
          </div>
          {!data &&
            [0, 1, 2].map((i) => (
              <div key={i} className="d-row">
                <div style={{ flex: 1, display: "grid", gap: 6 }}>
                  <Skeleton width="35%" />
                  <Skeleton width="85%" height={12} />
                </div>
              </div>
            ))}
          {data && data.recentMessages.length === 0 && (
            <p className="d-small d-muted" style={{ margin: 0 }}>
              Messages from your contact form show up here.
            </p>
          )}
          {data?.recentMessages.map((m) => (
            <Link key={m.id} href="/jas-dashboard/messages" className="d-row" style={{ color: "inherit", textDecoration: "none" }}>
              <div style={{ minWidth: 0, flex: 1 }}>
                <p style={{ margin: 0, fontSize: 14, fontWeight: 500 }}>{m.name}</p>
                <p className="d-truncate d-small d-muted" style={{ margin: "2px 0 0" }}>
                  {m.message}
                </p>
              </div>
              <span className="d-small d-subtle" style={{ flex: "none" }}>
                {timeAgo(m.createdAt)}
              </span>
            </Link>
          ))}
        </section>

        <div style={{ display: "grid", gap: 16 }}>
          <section className="d-card">
            <div className="d-card-head">
              <h2 className="d-h2">Print box</h2>
              {data &&
                (data.print.openSessions > 0 ? (
                  <span className="d-badge d-badge-warn">Open at a shop</span>
                ) : (
                  <span className="d-badge">Locked</span>
                ))}
            </div>
            <p className="d-small d-muted" style={{ margin: "0 0 14px" }}>
              {data ? (
                <>
                  {data.print.files} {data.print.files === 1 ? "file" : "files"}
                  {data.print.hidden ? `, ${data.print.hidden} hidden` : ""}.{" "}
                  {data.print.lastOpened ? `Last opened ${timeAgo(data.print.lastOpened)} ago.` : "Not opened at a shop yet."}
                </>
              ) : (
                <Skeleton width="70%" />
              )}
            </p>
            <Link href="/jas-dashboard/print" className="d-btn d-btn-sm">
              <FiPrinter size={14} />
              Open print box
            </Link>
          </section>

          <section className="d-card">
            <h2 className="d-h2" style={{ marginBottom: 8 }}>
              Quick actions
            </h2>
            <div style={{ display: "grid", gap: 2 }}>
              <Link href="/jas-dashboard/projects/create" className="d-nav" style={{ paddingLeft: 0 }}>
                <FiPlus size={16} style={{ color: "var(--d-accent)" }} />
                Add a project
              </Link>
              <Link href="/jas-dashboard/images" className="d-nav" style={{ paddingLeft: 0 }}>
                <FiImage size={16} style={{ color: "var(--d-accent)" }} />
                Upload an image
              </Link>
              <a href="/assets/resume/jobair-al-sarkar-resume.pdf" target="_blank" rel="noreferrer" className="d-nav" style={{ paddingLeft: 0 }}>
                <FiFileText size={16} style={{ color: "var(--d-accent)" }} />
                Open résumé
              </a>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
