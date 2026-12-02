"use client";

import { ArrowLeft, CheckCircle2, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { useConns } from "@/lib/hooks";
import { ChatIcon, HomeIcon, MatchIcon, MondyIcon, ProfileIcon } from "./icons";
import { Logo } from "./Logo";
import { cx } from "./ui";

const nav = [
  { href: "/home", label: "Home", icon: HomeIcon, match: ["/home", "/mood"] },
  { href: "/discover", label: "Match", icon: MatchIcon, match: ["/discover", "/profile"] },
  { href: "/connections", label: "Chat", icon: ChatIcon, match: ["/connections", "/chat"] },
  { href: "/mondy", label: "Mondy", icon: MondyIcon, match: ["/mondy"] },
  { href: "/me", label: "Profile", icon: ProfileIcon, match: ["/me"] },
];

export function BackButton({ href }: { href?: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => (href ? router.push(href) : router.back())}
      aria-label="Kembali"
      className="press -ml-2 inline-flex h-10 w-10 items-center justify-center rounded-full text-brand hover:bg-brand-soft"
    >
      <ArrowLeft size={22} />
    </button>
  );
}

export function AppShell({
  title,
  subtitle,
  action,
  logo,
  back,
  children,
  me,
}: {
  title?: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
  logo?: boolean;
  back?: string | true;
  children: ReactNode;
  me: string;
}) {
  const path = usePathname();
  const { incoming } = useConns(me);
  const [flash, setFlash] = useState<string | null>(null);

  useEffect(() => {
    try {
      const text = sessionStorage.getItem("mindo-flash");
      if (!text) return;
      sessionStorage.removeItem("mindo-flash");
      setFlash(text);
      const t = setTimeout(() => setFlash(null), 6000);
      return () => clearTimeout(t);
    } catch {
    }
  }, []);

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col bg-canvas">
      <div className="animate-page flex flex-1 flex-col">
        <header className="px-5 pt-5">
          {(logo || back || (action && !title)) && (
            <div className="mb-3 flex h-10 items-center justify-between">
              {back ? <BackButton href={back === true ? undefined : back} /> : logo ? <Logo size={30} /> : <span />}
              {action}
            </div>
          )}
          {title && (
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h1 className="text-[28px] font-bold leading-tight tracking-tight">{title}</h1>
                {subtitle && <p className="mt-1 text-[15px] leading-snug text-muted">{subtitle}</p>}
              </div>
              {!logo && !back && action}
            </div>
          )}
        </header>

        <main className="flex-1 px-5 pb-28 pt-5">
          {flash && (
            <div role="status" className="animate-rise mb-4 flex items-center gap-2.5 rounded-[16px] bg-ok-soft px-4 py-3 text-sm font-semibold text-ok">
              <CheckCircle2 size={18} className="shrink-0" />
              <span className="flex-1">{flash}</span>
              <button type="button" onClick={() => setFlash(null)} aria-label="Tutup pemberitahuan" className="rounded-full p-1 hover:bg-white/60">
                <X size={16} />
              </button>
            </div>
          )}
          {children}
        </main>
      </div>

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
                    "press relative flex min-h-[56px] flex-col items-center justify-center gap-1 pt-1 text-[11px]",
                    active ? "font-bold text-brand" : "font-medium text-muted hover:text-brand",
                  )}
                >
                  <span key={String(active)} className={active ? "animate-pop" : undefined}>
                    <Icon size={24} active={active} />
                  </span>
                  {label}
                  {badge > 0 && (
                    <span className="absolute left-1/2 top-1 ml-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-white">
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
