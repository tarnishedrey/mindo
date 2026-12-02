"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useMemo } from "react";
import { AppShell } from "@/components/AppShell";
import { RequireProfile } from "@/components/AuthProvider";
import { MoodMondy } from "@/components/Mondy";
import { Avatar, ButtonLink, EmptyState, ListSkeleton, ScoreRing, Tag, order } from "@/components/ui";
import { scoreMatch } from "@/lib/matching";
import { activeMood, moods } from "@/lib/mood";
import { toVector } from "@/lib/quiz";
import { useProfileList } from "@/lib/hooks";
import type { Mood, Profile } from "@/lib/types";

const modeText = (answers: number[]) => {
  const v = toVector(answers).mode;
  return v <= -0.25 ? "Suka online" : v >= 0.25 ? "Suka tatap muka" : "Online atau tatap muka";
};

function People({ me }: { me: Profile }) {
  const { key } = useParams<{ key: string }>();
  const mood = moods.find((m) => m.key === key);
  const { profiles, error } = useProfileList();
  const others = profiles ?? (error ? [] : null);

  const list = useMemo(
    () =>
      (others ?? [])
        .filter((p) => p.id !== me.id && activeMood(p) === key)
        .map((p) => ({ p, score: scoreMatch(me, p)?.score ?? 0 }))
        .sort((a, b) => b.score - a.score),
    [others, me, key],
  );

  if (!mood) return <EmptyState title="Mood tidak ditemukan" body="Kembali dan pilih salah satu study mood." />;

  return (
    <AppShell me={me.id} back="/mood" title={mood.label} subtitle={`${mood.hint}. Diurutkan dari yang paling cocok denganmu.`}>
      {!others && <ListSkeleton rows={4} />}
      {others && list.length === 0 && (
        <EmptyState
          art={<MoodMondy mood={key as Mood} size={96} />}
          title="Belum ada yang di mode ini"
          body="Coba mood lain, atau lihat semua rekomendasi."
          action={<ButtonLink href="/discover" variant="secondary">Lihat rekomendasi</ButtonLink>}
        />
      )}
      <ul className="stagger space-y-2.5">
        {list.map(({ p, score }, i) => (
          <li key={p.id} style={order(i)}>
            <Link href={`/profile/${p.id}`} className="press flex items-center gap-3.5 rounded-[20px] bg-surface-2 px-4 py-3 hover:bg-brand-soft">
              <Avatar name={p.fullName} size={44} />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2">
                  <span className="truncate font-semibold text-brand">{p.fullName}</span>
                  {p.isSample && <Tag>Contoh</Tag>}
                </span>
                <span className="block truncate text-[13px] text-muted">
                  {p.studyProgram || p.university} · {modeText(p.quizAnswers!)}
                </span>
              </span>
              <ScoreRing score={score} size={44} />
            </Link>
          </li>
        ))}
      </ul>
    </AppShell>
  );
}

export default function Page() {
  return <RequireProfile>{(me) => <People me={me} />}</RequireProfile>;
}
