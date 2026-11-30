"use client";

import { Coffee, HelpCircle, MessagesSquare, Target, Zap, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { getRepo, RepoError } from "@/lib/data";
import { activeMood, moods, todayKey } from "@/lib/mood";
import type { Mood, Profile } from "@/lib/types";
import { useAuth } from "./AuthProvider";
import { cx } from "./ui";

export const moodIcons: Record<Mood, LucideIcon> = {
  fokus: Target,
  diskusi: MessagesSquare,
  produktif: Zap,
  santai: Coffee,
  bantu: HelpCircle,
};

export function MoodPicker({ me }: { me: Profile }) {
  const { refreshProfile } = useAuth();
  const [busy, setBusy] = useState<Mood | null>(null);
  const [error, setError] = useState("");
  const current = activeMood(me);

  async function pick(m: Mood) {
    setBusy(m);
    setError("");
    try {
      await getRepo().saveMood(current === m ? null : m, todayKey());
      await refreshProfile();
    } catch (e) {
      setError(e instanceof RepoError ? e.message : "Mood gagal disimpan.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div>
      <div className="grid grid-cols-5 gap-1.5" role="radiogroup" aria-label="Mood belajar hari ini">
        {moods.map(({ key, label }) => {
          const Icon = moodIcons[key];
          const on = current === key;
          return (
            <button
              key={key}
              type="button"
              role="radio"
              aria-checked={on}
              disabled={busy !== null}
              onClick={() => void pick(key)}
              className={cx(
                "flex min-h-[76px] flex-col items-center justify-center gap-1.5 rounded-2xl border px-1 py-2 text-center text-[11px] font-medium leading-tight transition-colors",
                on ? "border-brand bg-brand text-white" : "border-line bg-surface text-ink hover:border-brand",
                busy === key && "opacity-60",
              )}
            >
              <Icon size={20} strokeWidth={on ? 2.4 : 2} className={on ? "text-white" : "text-accent"} />
              {label}
            </button>
          );
        })}
      </div>
      {error && <p className="mt-2 text-xs text-danger">{error}</p>}
    </div>
  );
}
