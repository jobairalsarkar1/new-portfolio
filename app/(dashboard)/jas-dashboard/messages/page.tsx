"use client";

import useSWR from "swr";
import { FiCornerUpLeft } from "react-icons/fi";
import { Empty, Notice, PageHeader, Skeleton, formatDate } from "../_components/ui";

type ContactMessage = {
  id: string;
  name: string;
  email: string;
  message: string;
  sentTo: string;
  deliveryStatus: string;
  error?: string | null;
  createdAt: string;
};

function Delivery({ status }: { status: string }) {
  if (status === "SENT") return <span className="d-badge d-badge-ok">Emailed to you</span>;
  if (status === "FAILED") return <span className="d-badge d-badge-danger">Email failed, saved here</span>;
  return <span className="d-badge d-badge-warn">Email pending</span>;
}

export default function MessagesPage() {
  const { data, error, isLoading } = useSWR<{ data: ContactMessage[] }>("/api/contact-messages", { refreshInterval: 60_000 });
  const messages = data?.data ?? [];

  return (
    <>
      <PageHeader
        title="Messages"
        description={data ? `${messages.length} ${messages.length === 1 ? "message" : "messages"} from your site's contact form, newest first.` : "From your site's contact form."}
      />

      {error && <Notice tone="danger">Couldn&rsquo;t load messages. Refresh to try again.</Notice>}

      <div style={{ display: "grid", gap: 12 }}>
        {isLoading &&
          [0, 1, 2].map((i) => (
            <div key={i} className="d-card" style={{ display: "grid", gap: 10 }}>
              <Skeleton width="30%" />
              <Skeleton width="90%" height={12} />
              <Skeleton width="70%" height={12} />
            </div>
          ))}

        {messages.map((m) => (
          <article key={m.id} className="d-card">
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-start", justifyContent: "space-between", gap: 10 }}>
              <div style={{ minWidth: 0 }}>
                <h2 style={{ margin: 0, fontSize: 15, fontWeight: 600 }}>{m.name}</h2>
                <p className="d-small d-muted" style={{ margin: "2px 0 0" }}>
                  {m.email} · {formatDate(m.createdAt, true)}
                </p>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Delivery status={m.deliveryStatus} />
                <a
                  className="d-btn d-btn-sm"
                  href={`mailto:${m.email}?subject=${encodeURIComponent("Re: your message on jobairalsarkar.com")}`}
                >
                  <FiCornerUpLeft size={14} />
                  Reply
                </a>
              </div>
            </div>
            <p style={{ margin: "14px 0 0", whiteSpace: "pre-wrap", lineHeight: 1.65, fontSize: 14 }}>{m.message}</p>
          </article>
        ))}
      </div>

      {data && messages.length === 0 && (
        <div className="d-card">
          <Empty title="No messages yet">When someone uses the contact form on your site, it shows up here.</Empty>
        </div>
      )}
    </>
  );
}
