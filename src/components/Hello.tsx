"use client";

import { useEffect, useState } from "react";
import { firstName } from "@/lib/format";
import { useAuth } from "./AuthProvider";
import { Logo } from "./Logo";
import { MondyWave } from "./Mondy";
import { cx } from "./ui";

export const helloKey = "mindo-hello";

export const helloScript = `try{var p=location.pathname;if(p!=="/"&&p!=="/login"&&!sessionStorage.getItem("${helloKey}")&&!matchMedia("(prefers-reduced-motion: reduce)").matches)document.documentElement.setAttribute("data-hello","")}catch(e){}`;

export function MondyHello({ text, width = 260, className }: { text: string; width?: number; className?: string }) {
  return (
    <div className={cx("relative", className)}>
      <p
        role="status"
        className="hi-bubble absolute right-3 top-0 z-10 whitespace-nowrap rounded-[18px] rounded-bl-[6px] border border-line bg-surface px-4 py-2.5 text-[15px] font-bold text-brand shadow-[0_6px_20px_rgba(63,38,20,0.12)]"
      >
        {text} <span className="wave-hand">👋</span>
      </p>
      <div className="flex justify-center overflow-hidden pt-14">
        <div className="mondy-rise">
          <div style={{ marginBottom: -Math.round(width * 0.06) }}>
            <MondyWave width={width} className="mondy-hi block" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function HelloSplash() {
  const { profile } = useAuth();
  const [leaving, setLeaving] = useState(false);
  const [on, setOn] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    if (!root.hasAttribute("data-hello")) return;
    setOn(true);
    try {
      sessionStorage.setItem(helloKey, "1");
    } catch {
    }
    const out = setTimeout(() => setLeaving(true), 2500);
    const end = setTimeout(() => root.removeAttribute("data-hello"), 2900);
    return () => {
      clearTimeout(out);
      clearTimeout(end);
    };
  }, []);

  const skip = () => {
    setLeaving(true);
    setTimeout(() => document.documentElement.removeAttribute("data-hello"), 350);
  };

  return (
    <div aria-hidden={leaving} onClick={skip} className={cx("hello-splash fixed inset-0 z-50 flex-col items-center overflow-hidden bg-canvas", leaving && "fade-out")}>
      {on && (
        <>
          <div className="fade-in mt-[22vh]">
            <Logo size={44} />
          </div>
          <MondyHello className="mt-auto" width={300} text={profile ? `Hai, ${firstName(profile.fullName)}!` : "Hai, aku Mondy!"} />
        </>
      )}
    </div>
  );
}
