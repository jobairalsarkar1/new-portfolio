"use client";

import Link from "next/link";
import { signOut } from "next-auth/react";

export default function Unauthorized() {
  return (
    <div className="relative min-h-screen bg-[#0a0f1a] overflow-hidden">
      {/* Floating shapes */}
      <div className="absolute -top-24 -left-24 w-64 h-64 bg-gray-700/20 rounded-full filter blur-3xl animate-float-slow" />
      <div className="absolute bottom-1/4 -right-24 w-96 h-96 bg-gray-800/10 rounded-full filter blur-3xl animate-float-medium" />

      {/* Main content */}
      <div className="relative z-10 flex flex-col items-center justify-center min-h-screen p-4 text-center">
        <div className="max-w-md mx-auto">
          {/* Animated icon placeholder */}
          <div className="relative mb-8"></div>

          <h1 className="text-5xl font-bold text-gray-100 mb-4">
            <span className="bg-gradient-to-r from-gray-400 to-gray-200 bg-clip-text text-transparent">
              401
            </span>
          </h1>

          <p className="text-xl text-gray-400 mb-8">
            This account can&rsquo;t open the dashboard.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            {/* Switch account */}
            <button
              onClick={() => signOut({ callbackUrl: "/sign-in" })}
              className="relative px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-medium transition-all group overflow-hidden"
            >
              <span className="relative z-10 flex items-center justify-center gap-2">
                Use another account
              </span>
              <span className="absolute inset-0 bg-gradient-to-r from-gray-600 to-gray-500 opacity-0 group-hover:opacity-100 transition-opacity" />
            </button>

            <Link
              href="/"
              className="relative px-6 py-3 border border-gray-700 hover:border-gray-500 text-gray-300 rounded-lg font-medium transition-all group overflow-hidden"
            >
              <span className="relative z-10 flex items-center justify-center gap-2">
                Home
              </span>
              <span className="absolute inset-0 bg-gray-800/40 opacity-0 group-hover:opacity-100 transition-opacity" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
