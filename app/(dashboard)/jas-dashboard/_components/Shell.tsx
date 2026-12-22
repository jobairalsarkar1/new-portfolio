"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SessionProvider, signOut, useSession } from "next-auth/react";
import { SWRConfig } from "swr";
import {
  FiCpu,
  FiExternalLink,
  FiFolder,
  FiGrid,
  FiImage,
  FiLogOut,
  FiMail,
  FiMenu,
  FiMoon,
  FiPrinter,
  FiSun,
  FiUsers,
  FiX,
} from "react-icons/fi";
import { applyTheme, currentTheme } from "@/app/(site)/_lib/theme";
import { fetcher } from "./ui";

const NAV = [
  { title: "Overview", href: "/jas-dashboard", icon: FiGrid },
  { title: "Projects", href: "/jas-dashboard/projects", icon: FiFolder },
  { title: "Skills", href: "/jas-dashboard/skills", icon: FiCpu },
  { title: "Images", href: "/jas-dashboard/images", icon: FiImage },
  { title: "Messages", href: "/jas-dashboard/messages", icon: FiMail },
  { title: "Print box", href: "/jas-dashboard/print", icon: FiPrinter },
  { title: "Users", href: "/jas-dashboard/users", icon: FiUsers },
];

function isActive(pathname: string, href: string) {
  return href === "/jas-dashboard" ? pathname === href : pathname.startsWith(href);
}

function ThemeButton() {
  const [theme, setTheme] = useState<"light" | "dark" | null>(null);
  useEffect(() => setTheme(currentTheme()), []);

  const next = theme === "dark" ? "light" : "dark";
  return (
    <button
      type="button"
      className="d-nav"
      style={{ border: 0, background: "transparent", width: "100%", cursor: "pointer", fontFamily: "inherit", textAlign: "left" }}
      onClick={() => {
        applyTheme(next);
        setTheme(next);
      }}
    >
      {theme === "dark" ? <FiSun size={17} /> : <FiMoon size={17} />}
      {theme === "dark" ? "Light mode" : "Dark mode"}
    </button>
  );
}

function Sidebar({ open, onNavigate }: { open: boolean; onNavigate: () => void }) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const name = session?.user?.name || session?.user?.email || "";
  const initials = name
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  return (
    <aside className="d-side" data-open={open} aria-label="Dashboard">
      <div className="d-brand">
        <span className="d-dot" />
        Jobair <small>Dashboard</small>
      </div>
      <nav style={{ display: "flex", flexDirection: "column", gap: 2 }}>
        {NAV.map(({ title, href, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className="d-nav"
            aria-current={isActive(pathname, href) ? "page" : undefined}
            onClick={onNavigate}
          >
            <Icon size={17} />
            {title}
          </Link>
        ))}
      </nav>

      <div className="d-side-foot">
        <Link href="/" className="d-nav" target="_blank" rel="noreferrer">
          <FiExternalLink size={17} />
          View site
        </Link>
        <ThemeButton />
        {session?.user && (
          <div className="d-user">
            <span className="d-avatar">{initials || "?"}</span>
            <div style={{ minWidth: 0, flex: 1 }}>
              <p className="d-truncate" style={{ margin: 0, fontSize: 13, fontWeight: 500 }}>
                {session.user.name || "Signed in"}
              </p>
              <p className="d-truncate d-subtle" style={{ margin: 0, fontSize: 12 }}>
                {session.user.email}
              </p>
            </div>
            <button
              type="button"
              className="d-btn d-icon-btn"
              aria-label="Sign out"
              title="Sign out"
              onClick={() => signOut({ callbackUrl: "/sign-in" })}
            >
              <FiLogOut size={16} />
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}

export default function Shell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const current = NAV.find((item) => isActive(pathname, item.href));

  return (
    <SessionProvider>
      {/* One shared cache: pages show what they loaded last time straight away,
          then refresh in the background. */}
      <SWRConfig value={{ fetcher, dedupingInterval: 10_000, revalidateOnFocus: false, keepPreviousData: true }}>
        <div className="dash">
          <div className="d-app">
            <div className="d-topbar">
              <button type="button" className="d-btn d-icon-btn" aria-label="Open menu" onClick={() => setOpen(true)}>
                <FiMenu size={20} />
              </button>
              <span style={{ fontWeight: 600, fontSize: 15 }}>{current?.title ?? "Dashboard"}</span>
              <span style={{ width: 32 }} />
            </div>
            <div className="d-scrim" data-open={open} onClick={() => setOpen(false)} />
            <Sidebar open={open} onNavigate={() => setOpen(false)} />
            {open && (
              <button
                type="button"
                className="d-btn d-icon-btn"
                aria-label="Close menu"
                onClick={() => setOpen(false)}
                style={{ position: "fixed", top: 12, left: 244, zIndex: 55, background: "var(--d-raised)" }}
              >
                <FiX size={18} />
              </button>
            )}
            <main className="d-main">
              <div className="d-page">{children}</div>
            </main>
          </div>
        </div>
      </SWRConfig>
    </SessionProvider>
  );
}
