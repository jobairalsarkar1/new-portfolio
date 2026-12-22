import React from "react";
import SignInWithGithub from "@/components/auth-buttons/SignInWithGithub";
import SignInWithGoogle from "@/components/auth-buttons/SignInWithGoogle";

// Only return to a page on this site, never to an outside address.
function safeReturnPath(value: string | undefined) {
  if (value && value.startsWith("/") && !value.startsWith("//")) return value;
  return "/jas-dashboard";
}

const errors: Record<string, string> = {
  AccessDenied: "This account isn't allowed to sign in here.",
  OAuthAccountNotLinked: "That email already signs in with a different provider. Use the one you used before.",
};

const Page = async ({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string; error?: string }>;
}) => {
  const { callbackUrl, error } = await searchParams;
  const redirectTo = safeReturnPath(callbackUrl);
  const message = error ? errors[error] ?? "Sign-in didn't work. Please try again." : null;

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-[#0a0f1a] text-white relative overflow-hidden">
      {/* Background Shapes */}
      <div className="absolute inset-0 z-0 overflow-hidden">
        <div className="absolute w-[600px] h-[800px] bg-gradient-to-br from-gray-800/40 to-blue-900/30 rounded-[10%] -top-40 -left-60 rotate-[-20deg] opacity-70"></div>
        <div className="absolute w-[700px] h-[600px] bg-gradient-to-tr from-gray-700/30 to-gray-900/20 rounded-[8%] -top-20 -right-40 rotate-[30deg] opacity-60"></div>
        <div className="absolute w-[400px] h-[500px] bg-gradient-to-b from-gray-600/20 to-blue-800/30 rounded-[12%] bottom-[-150px] left-1/3 rotate-[15deg] opacity-50"></div>
      </div>

      {/* Sign-in Form */}
      <div className="flex flex-1 justify-center items-center z-10 px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-white/10 bg-gradient-to-br from-white/5 to-white/0 backdrop-blur-xl p-8 shadow-xl">
          <h2 className="text-2xl font-bold mb-2 text-white text-center">Sign in</h2>
          <p className="mb-6 text-center text-sm text-gray-400">For the site owner&rsquo;s dashboard.</p>

          {message && (
            <p role="alert" className="mb-6 rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200">
              {message}
            </p>
          )}

          {/* Social Login Buttons */}
          <div className="flex flex-col sm:flex-row gap-4">
            <SignInWithGoogle redirectTo={redirectTo} />
            <SignInWithGithub redirectTo={redirectTo} />
          </div>
        </div>
      </div>
    </div>
  );
};

export default Page;
