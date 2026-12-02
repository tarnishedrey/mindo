"use client";

import { Check } from "lucide-react";
import { useState } from "react";
import { getRepo, RepoError } from "@/lib/data";
import { activeMood, moods, todayKey } from "@/lib/mood";
import type { Mood, Profile } from "@/lib/types";
import { useAuth } from "./AuthProvider";
import { MoodMondy } from "./Mondy";
import { cx } from "./ui";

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
      <div className="grid grid-cols-5 gap-2 pt-1" role="radiogroup" aria-label="Study mood hari ini">
        {moods.map(({ key, label, short }) => {
          const on = current === key;
          return (
            <button
              key={key}
              type="button"
              role="radio"
              aria-checked={on}
              aria-label={label}
              disabled={busy !== null}
              onClick={() => void pick(key)}
              className={cx(
                "press relative flex aspect-[4/5] flex-col items-center justify-center gap-1 rounded-[18px] px-0.5",
                on ? "bg-brand-soft ring-2 ring-brand" : "bg-accent-soft hover:ring-1 hover:ring-brand/40",
                busy === key && "opacity-60",
              )}
            >
              {on && (
                <span className="animate-pop absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-brand text-white">
                  <Check size={12} strokeWidth={3} />
                </span>
              )}
              <MoodMondy key={String(on)} mood={key} size={40} className={on ? "animate-hop" : undefined} />
              <span className="text-[10px] font-bold leading-tight text-brand">{short}</span>
            </button>
          );
        })}
      </div>
      {error && <p className="mt-2 text-xs text-danger">{error}</p>}
    </div>
  );
}
