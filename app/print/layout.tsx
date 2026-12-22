import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./print.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "Print box",
  robots: { index: false, follow: false, nocache: true },
  referrer: "no-referrer",
};

export default function PrintLayout({ children }: { children: React.ReactNode }) {
  return <div className={`pb ${inter.variable}`}>{children}</div>;
}
