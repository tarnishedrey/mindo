"use client";

import { Compass, House, MessageCircle, PawPrint, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useConns } from "@/lib/hooks";
import { cx } from "./ui";

const nav = [
  { href: "/home", label: "Beranda", icon: House, match: ["/home"] },
  { href: "/discover", label: "Cari", icon: Compass, match: ["/discover", "/profile"] },
  { href: "/connections", label: "Chat", icon: MessageCircle, match: ["/connections", "/chat"] },
  { href: "/mondy", label: "Mondy", icon: PawPrint, match: ["/mondy"] },
  { href: "/me", label: "Profil", icon: UserRound, match: ["/me"] },
];

export function AppShell({
  title,
  subtitle,
  action,
  children,
  me,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  me: string;
}) {
  const path = usePathname();
  const { incoming } = useConns(me);

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col bg-canvas">
      <header className="sticky top-0 z-10 bg-canvas/90 px-5 pb-3 pt-5 backdrop-blur">
        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0">
            <h1 className="truncate text-[22px] font-bold leading-tight text-ink">{title}</h1>
            {subtitle && <p className="mt-0.5 truncate text-[13px] text-muted">{subtitle}</p>}
          </div>
          {action}
        </div>
      </header>

      <main className="flex-1 px-5 pb-28 pt-2">{children}</main>

      <nav className="pb-safe fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface/95 backdrop-blur" aria-label="Navigasi utama">
        <ul className="mx-auto grid max-w-md grid-cols-5">
          {nav.map(({ href, label, icon: Icon, match }) => {
            const active = match.some((m) => path.startsWith(m));
            const badge = href === "/connections" ? incoming.length : 0;
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cx(
                    "relative flex flex-col items-center gap-1 pt-2.5 text-[11px] font-medium",
                    active ? "text-brand" : "text-faint hover:text-muted",
                  )}
                >
                  <span className={cx("flex h-8 w-12 items-center justify-center rounded-full transition-colors", active && "bg-brand-soft")}>
                    <Icon size={21} strokeWidth={active ? 2.4 : 2} />
                  </span>
                  {label}
                  {badge > 0 && (
                    <span className="absolute left-1/2 top-1.5 ml-2.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-white">
                      {badge}
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}

export function PlainShell({ children }: { children: ReactNode }) {
  return <div className="mx-auto flex min-h-dvh max-w-md flex-col bg-canvas">{children}</div>;
}
