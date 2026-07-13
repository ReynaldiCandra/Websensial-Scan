"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Search,
  Users,
  MessageSquare,
  Receipt,
  Settings,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/theme-toggle";

const ICONS: Record<string, LucideIcon> = {
  LayoutDashboard,
  Search,
  Users,
  MessageSquare,
  Receipt,
  Settings,
};

const NAV = [
  { href: "/", label: "Dashboard", icon: "LayoutDashboard" },
  { href: "/prospecting", label: "Prospecting", icon: "Search" },
  { href: "/prospects", label: "Prospects", icon: "Users" },
  { href: "/templates", label: "WA Templates", icon: "MessageSquare" },
  { href: "/invoices", label: "Invoices", icon: "Receipt" },
  { href: "/settings", label: "Settings", icon: "Settings" },
] as const;

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 border-r border-[var(--color-border)] bg-[var(--color-bg-elevated)]">
      <div className="flex items-center gap-2.5 px-5 h-16 shrink-0">
        <div className="h-8 w-8 rounded-lg ws-gradient-primary flex items-center justify-center font-bold text-white shrink-0">
          W
        </div>
        <span className="font-semibold text-[var(--color-text)] tracking-tight">
          Websensial
        </span>
      </div>

      <nav className="flex-1 px-3 py-2 space-y-1 overflow-y-auto">
        {NAV.map((item) => {
          const Icon = ICONS[item.icon];
          const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors",
                active
                  ? "bg-[var(--color-primary)]/15 text-[var(--color-primary-light)]"
                  : "text-[var(--color-text-muted)] hover:bg-white/5 hover:text-[var(--color-text)]"
              )}
            >
              <Icon size={18} strokeWidth={2} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="px-3 py-3 border-t border-[var(--color-border)] space-y-2">
        <ThemeToggle />
        <div className="flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-white/5">
          <div className="h-8 w-8 rounded-full ws-gradient-primary shrink-0" />
          <div className="min-w-0">
            <p className="text-sm font-medium truncate text-[var(--color-text)]">Tim Websensial</p>
            <p className="text-xs text-[var(--color-text-faint)] truncate">Agency workspace</p>
          </div>
        </div>
      </div>
    </aside>
  );
}
