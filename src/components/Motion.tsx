"use client";

import { useEffect, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import type { Face } from "@/lib/streak";
import { Mondy } from "./Mondy";

const colors = ["#e08a2e", "#5c381f", "#b37b4d", "#24744b", "#f3a3a3", "#f6c87a"];

export function Confetti({ count = 22 }: { count?: number }) {
  return (
    <span aria-hidden className="pointer-events-none absolute left-1/2 top-1/2">
      {Array.from({ length: count }, (_, i) => {
        const angle = (i / count) * Math.PI * 2 + (i % 3) * 0.35;
        const dist = 90 + ((i * 37) % 70);
        const style = {
          "--x": `${Math.cos(angle) * dist}px`,
          "--y": `${Math.sin(angle) * dist - 30}px`,
          "--r": `${((i * 73) % 360) - 180}deg`,
          background: colors[i % colors.length],
          width: i % 2 ? 7 : 9,
          height: i % 2 ? 11 : 7,
          animationDelay: `${(i % 5) * 25}ms`,
        } as CSSProperties;
        return <span key={i} className="confetti absolute -ml-1 -mt-1 rounded-[2px]" style={style} />;
      })}
    </span>
  );
}

export function Celebrate({ face, title, body, onDone }: { face: Face; title: string; body: string; onDone: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDone, 3200);
    return () => clearTimeout(t);
  }, [onDone]);

  if (typeof document === "undefined") return null;
  return createPortal(
    <div role="status" aria-live="polite" className="fade-in fixed inset-0 z-40 flex items-center justify-center bg-brand-strong/30 px-8" onClick={onDone}>
      <div className="animate-pop relative w-full max-w-xs rounded-[28px] bg-surface px-6 pb-6 pt-7 text-center shadow-xl">
        <Confetti />
        <div className="mx-auto flex h-28 w-28 items-end justify-center rounded-full bg-accent-soft">
          <Mondy face={face} size={92} className="animate-jump" />
        </div>
        <p className="mt-4 text-xl font-bold text-brand">{title}</p>
        <p className="mt-1 text-sm text-muted">{body}</p>
      </div>
    </div>,
    document.body,
  );
}
