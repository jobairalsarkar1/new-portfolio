import type { Metadata } from "next";
import { Inter } from "next/font/google";
import Shell from "./_components/Shell";
import "./dashboard.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  title: "Dashboard | Jobair Al Sarkar",
  robots: { index: false, follow: false },
};

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={inter.variable}>
      <Shell>{children}</Shell>
    </div>
  );
}
