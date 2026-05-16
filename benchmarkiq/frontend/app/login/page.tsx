// frontend/app/login/page.tsx
"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { Zap } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [isRegister, setIsRegister] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ name: "", email: "", password: "" });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      if (isRegister) {
        await api.register({ name: form.name, email: form.email, password: form.password });
      }

      const result = await signIn("credentials", {
        email: form.email,
        password: form.password,
        redirect: false,
      });

      if (result?.error) {
        setError("Invalid credentials. Please try again.");
      } else {
        router.push("/dashboard");
        router.refresh();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left panel — brand */}
      <div className="hidden lg:flex lg:w-1/2 relative bg-surface items-center justify-center p-12">
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-1/3 left-1/4 w-80 h-80 bg-accent-indigo/10 rounded-full blur-[100px]" />
          <div className="absolute bottom-1/4 right-1/3 w-64 h-64 bg-accent-emerald/8 rounded-full blur-[80px]" />
        </div>
        <div className="relative z-10 max-w-lg">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-accent-indigo to-accent-emerald flex items-center justify-center shadow-xl shadow-accent-indigo/30">
              <Zap className="w-6 h-6 text-white" />
            </div>
            <span className="text-3xl font-bold tracking-tight">
              Benchmark<span className="gradient-text">IQ</span>
            </span>
          </div>
          <h2 className="text-4xl font-bold leading-tight mb-4">
            Compare LLMs with{" "}
            <span className="gradient-text">precision</span>
          </h2>
          <p className="text-muted text-lg leading-relaxed">
            Benchmark Gemini, Llama, Mixtral, and DeepSeek side by side.
            Measure latency, cost, and quality — all in one dashboard.
          </p>
          <div className="flex gap-3 mt-8">
            {["GOOGLE", "GROQ", "OPENROUTER"].map((p) => (
              <span
                key={p}
                className="px-3 py-1.5 rounded-full bg-card border border-border text-xs text-muted"
              >
                {p}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Right panel — form */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-sm animate-slide-up">
          {/* Mobile logo */}
          <div className="flex items-center gap-2 mb-8 lg:hidden">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-accent-indigo to-accent-emerald flex items-center justify-center">
              <Zap className="w-4 h-4 text-white" />
            </div>
            <span className="text-lg font-bold">
              Benchmark<span className="gradient-text">IQ</span>
            </span>
          </div>

          <h1 className="text-2xl font-bold mb-1">
            {isRegister ? "Create Account" : "Welcome Back"}
          </h1>
          <p className="text-muted text-sm mb-8">
            {isRegister
              ? "Start benchmarking LLMs today"
              : "Sign in to your account"}
          </p>

          {error && (
            <div className="mb-6 p-3 bg-accent-rose-muted border border-accent-rose/30 rounded-lg text-sm text-accent-rose">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {isRegister && (
              <div>
                <label className="block text-sm font-medium mb-1.5">Name</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                  className="w-full px-4 py-3 bg-card border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent-indigo focus:border-transparent transition-all placeholder:text-muted-foreground"
                  placeholder="John Doe"
                />
              </div>
            )}

            <div>
              <label className="block text-sm font-medium mb-1.5">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                required
                className="w-full px-4 py-3 bg-card border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent-indigo focus:border-transparent transition-all placeholder:text-muted-foreground"
                placeholder="you@example.com"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1.5">Password</label>
              <input
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                required
                minLength={8}
                className="w-full px-4 py-3 bg-card border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent-indigo focus:border-transparent transition-all placeholder:text-muted-foreground"
                placeholder="••••••••"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-accent-indigo hover:bg-accent-indigo-hover disabled:opacity-50 text-white font-medium rounded-lg transition-all text-sm cursor-pointer"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  {isRegister ? "Creating..." : "Signing in..."}
                </span>
              ) : isRegister ? (
                "Create Account"
              ) : (
                "Sign In"
              )}
            </button>
          </form>

          <p className="text-center text-sm text-muted mt-6">
            <button
              type="button"
              onClick={() => { setIsRegister(!isRegister); setError(""); }}
              className="text-accent-indigo hover:text-accent-indigo-hover transition-colors cursor-pointer"
            >
              {isRegister ? "Already have an account? Sign in" : "Don't have an account? Register"}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
