"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { RequireProfile } from "@/components/AuthProvider";
import { MoodIcon } from "@/components/icons";
import { ListSkeleton, order } from "@/components/ui";
import { activeMood, moods } from "@/lib/mood";
import { useProfileList } from "@/lib/hooks";
import type { Profile } from "@/lib/types";

function MoodList({ me }: { me: Profile }) {
  const { profiles, error } = useProfileList();
  const others = profiles ?? (error ? [] : null);
  const count = (k: string) => (others ?? []).filter((p) => p.id !== me.id && activeMood(p) === k).length;
  const mine = activeMood(me);

  return (
    <AppShell me={me.id} back="/home" title="Teman satu mood" subtitle="Pilih study mood untuk melihat siapa yang sedang di mode itu hari ini.">
      {!others && <ListSkeleton rows={5} tall />}
      {others && (
        <div className="stagger space-y-3">
          {moods.map((m, i) => (
            <Link key={m.key} href={`/mood/${m.key}`} className="press flex items-center gap-4 rounded-[24px] p-4" style={{ background: m.tint, ...order(i) }}>
              <span className="flex h-12 w-12 shrink-0 items-center justify-center text-brand">
                <MoodIcon mood={m.key} size={40} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[17px] font-bold text-brand">{m.label}</span>
                <span className="mt-0.5 block text-[13px] text-muted">{m.hint}</span>
                <span className="mt-1.5 flex items-center gap-2 text-xs font-semibold text-brand">
                  {count(m.key)} orang hari ini
                  {mine === m.key && <span className="whitespace-nowrap rounded-full bg-brand px-2 py-0.5 text-[10px] font-bold text-white">Mood kamu</span>}
                </span>
              </span>
              <ChevronRight size={20} className="shrink-0 text-brand" />
            </Link>
          ))}
        </div>
      )}
    </AppShell>
  );
}

export default function Page() {
  return <RequireProfile>{(me) => <MoodList me={me} />}</RequireProfile>;
}
