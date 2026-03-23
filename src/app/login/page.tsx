"use client";

import { useState } from "react";
import { createBrowserClient } from "@supabase/ssr";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [signUpSuccess, setSignUpSuccess] = useState(false);
  const router = useRouter();

  function getSupabase() {
    return createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      if (isSignUp) {
        const { error: signUpError } = await getSupabase().auth.signUp({
          email,
          password,
        });
        if (signUpError) {
          setError(signUpError.message);
          return;
        }
        // Seed initial data for the new user
        await fetch("/api/auth/seed", { method: "POST" });
        setSignUpSuccess(true);
        // Auto-sign in after signup
        const { error: signInError } = await getSupabase().auth.signInWithPassword({
          email,
          password,
        });
        if (!signInError) {
          router.push("/");
          router.refresh();
        }
      } else {
        const { error: signInError } = await getSupabase().auth.signInWithPassword({
          email,
          password,
        });
        if (signInError) {
          setError(signInError.message);
          return;
        }
        router.push("/");
        router.refresh();
      }
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (signUpSuccess) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <div className="cs-card p-8 w-full max-w-sm text-center">
          <h1
            className="text-xl mb-4"
            style={{ fontFamily: "var(--font-display)" }}
          >
            Account created
          </h1>
          <p className="text-text-secondary text-[15px]">
            Signing you in...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <div className="cs-card p-8 w-full max-w-sm">
        <div className="text-center mb-8">
          <h1
            className="text-2xl tracking-wide mb-1"
            style={{ fontFamily: "var(--font-display)" }}
          >
            Clearsight
          </h1>
          <p className="text-text-muted text-[14px]">
            Estate property administration
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-text-secondary text-[13px] font-medium mb-1">
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              className="w-full px-3 py-2.5 border border-border rounded bg-background text-text-primary text-[15px] focus:border-accent focus:outline-none"
              placeholder="you@example.com"
            />
          </div>

          <div>
            <label className="block text-text-secondary text-[13px] font-medium mb-1">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete={isSignUp ? "new-password" : "current-password"}
              minLength={6}
              className="w-full px-3 py-2.5 border border-border rounded bg-background text-text-primary text-[15px] focus:border-accent focus:outline-none"
              placeholder={isSignUp ? "At least 6 characters" : "Your password"}
            />
          </div>

          {error && (
            <p className="text-destructive text-[13px]">{error}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 bg-accent text-white rounded text-[15px] font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            {loading
              ? "Please wait..."
              : isSignUp
              ? "Create account"
              : "Sign in"}
          </button>
        </form>

        <div className="mt-6 text-center">
          <button
            onClick={() => {
              setIsSignUp(!isSignUp);
              setError("");
            }}
            className="text-text-muted text-[13px] hover:text-text-secondary transition-colors"
          >
            {isSignUp
              ? "Already have an account? Sign in"
              : "Need an account? Create one"}
          </button>
        </div>
      </div>
    </div>
  );
}
