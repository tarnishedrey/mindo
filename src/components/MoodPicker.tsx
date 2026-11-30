"use client";

import { useState } from "react";
import { getRepo, RepoError } from "@/lib/data";
import { activeMood, moods, todayKey } from "@/lib/mood";
import type { Mood, Profile } from "@/lib/types";
import { useAuth } from "./AuthProvider";
import { MoodIcon } from "./icons";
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
      <div className="grid grid-cols-5 gap-1.5" role="radiogroup" aria-label="Mood belajar hari ini">
        {moods.map(({ key, label }) => {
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
                "group flex flex-col items-center gap-1.5 text-center text-[11px] leading-tight transition-opacity",
                on ? "font-bold text-brand" : "font-medium text-muted",
                busy === key && "opacity-60",
              )}
            >
              <span
                className={cx(
                  "flex h-14 w-14 items-center justify-center rounded-2xl transition-colors",
                  on ? "bg-brand text-white shadow-sm" : "bg-accent-soft text-brand group-hover:bg-brand-soft",
                )}
              >
                <MoodIcon mood={key} size={28} />
              </span>
              {label}
            </button>
          );
        })}
      </div>
      {error && <p className="mt-2 text-xs text-danger">{error}</p>}
    </div>
  );
}
