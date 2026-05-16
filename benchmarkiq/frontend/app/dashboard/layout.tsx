// frontend/app/dashboard/layout.tsx
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { useAuthSession } from "@/lib/session";
import {
  LayoutDashboard,
  Cpu,
  FileText,
  Play,
  BarChart3,
  History,
  Settings,
  Zap,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { useState } from "react";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/dashboard/run", label: "New Run", icon: Play },
  { href: "/dashboard/models", label: "Models", icon: Cpu },
  { href: "/dashboard/prompts", label: "Prompts", icon: FileText },
  { href: "/dashboard/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/dashboard/history", label: "History", icon: History },
];

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { userName } = useAuthSession();
  const [mobileOpen, setMobileOpen] = useState(false);

  const initial = userName.charAt(0).toUpperCase();

  const navContent = (
    <>
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = item.exact
            ? pathname === item.href
            : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`
                flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium
                transition-all duration-200
                ${
                  isActive
                    ? "bg-accent-indigo-muted text-accent-indigo border-l-2 border-accent-indigo"
                    : "text-muted hover:text-foreground hover:bg-card border-l-2 border-transparent"
                }
              `}
            >
              <Icon className="w-4 h-4 shrink-0" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="p-3 border-t border-border space-y-1">
        <Link
          href="/dashboard/settings"
          onClick={() => setMobileOpen(false)}
          className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-muted hover:text-foreground hover:bg-card transition-all border-l-2 border-transparent"
        >
          <Settings className="w-4 h-4" />
          Settings
        </Link>
        <button
          onClick={() => signOut({ callbackUrl: "/login" })}
          className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-muted hover:text-accent-rose hover:bg-accent-rose-muted transition-all w-full cursor-pointer border-l-2 border-transparent"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>
    </>
  );

  return (
    <div className="flex min-h-screen">
      {/* Desktop sidebar */}
      <aside className="hidden md:flex fixed inset-y-0 left-0 z-40 w-64 bg-surface border-r border-border flex-col"
        style={{ background: "linear-gradient(180deg, rgba(18,18,26,1) 0%, rgba(10,10,15,1) 100%)" }}
      >
        <div className="h-16 flex items-center gap-2.5 px-6 border-b border-border">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-accent-indigo to-accent-emerald flex items-center justify-center shadow-lg shadow-accent-indigo/20">
            <Zap className="w-4 h-4 text-white" />
          </div>
          <span className="text-lg font-bold tracking-tight">
            Benchmark<span className="gradient-text">IQ</span>
          </span>
        </div>
        {navContent}
      </aside>

      {/* Mobile sidebar */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black/60" onClick={() => setMobileOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-64 bg-surface border-r border-border flex flex-col">
            <div className="h-16 flex items-center justify-between px-6 border-b border-border">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-accent-indigo to-accent-emerald flex items-center justify-center">
                  <Zap className="w-4 h-4 text-white" />
                </div>
                <span className="text-lg font-bold">Benchmark<span className="gradient-text">IQ</span></span>
              </div>
              <button onClick={() => setMobileOpen(false)} className="text-muted hover:text-foreground cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            {navContent}
          </aside>
        </div>
      )}

      {/* Main */}
      <main className="flex-1 md:ml-64">
        <header className="h-16 border-b border-border flex items-center justify-between px-4 md:px-8 bg-background/80 backdrop-blur-sm sticky top-0 z-30">
          <button
            className="md:hidden text-muted hover:text-foreground cursor-pointer"
            onClick={() => setMobileOpen(true)}
          >
            <Menu className="w-5 h-5" />
          </button>
          <div />
          <div className="flex items-center gap-3">
            <span className="text-sm text-muted hidden sm:block">{userName}</span>
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-accent-indigo to-accent-emerald flex items-center justify-center text-xs font-bold text-white">
              {initial}
            </div>
          </div>
        </header>
        <div className="p-4 md:p-8">{children}</div>
      </main>
    </div>
  );
}
