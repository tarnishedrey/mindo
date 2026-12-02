"use client";

import { Bell, CalendarClock, ChevronRight, Handshake, MapPin, Radar, Video } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { AppShell } from "@/components/AppShell";
import { RequireProfile } from "@/components/AuthProvider";
import { MatchIcon } from "@/components/icons";
import { MoodMondy } from "@/components/Mondy";
import { MoodPicker } from "@/components/MoodPicker";
import { PairCard } from "@/components/PairCard";
import { Card, SearchField, SectionTitle, Skeleton, order } from "@/components/ui";
import { firstName, fmtDay } from "@/lib/format";
import { usePairs } from "@/lib/hooks";
import { activeMood, moodOf } from "@/lib/mood";
import { agreedBy, nextSession } from "@/lib/streak";
import type { Profile } from "@/lib/types";

function Feature({ i, href, icon, title, body }: { i: number; href: string; icon: ReactNode; title: string; body: string }) {
  return (
    <Link href={href} style={order(i)} className="press flex items-center gap-4 rounded-[24px] bg-accent-soft p-4 hover:bg-brand-soft">
      <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-surface text-brand">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-base font-bold text-brand">{title}</span>
        <span className="mt-0.5 block text-[13px] leading-snug text-muted">{body}</span>
      </span>
      <ChevronRight size={20} className="shrink-0 text-brand" />
    </Link>
  );
}

function Home({ me }: { me: Profile }) {
  const router = useRouter();
  const { pairs, conns, people, loaded } = usePairs(me.id);
  const [query, setQuery] = useState("");
  const mood = activeMood(me);
  const incoming = conns.incoming;

  const upcoming = pairs
    .map((p) => ({ pair: p, s: nextSession(p.msgs) }))
    .filter((x) => x.s)
    .sort((a, b) => `${a.s!.session!.date}${a.s!.session!.time}`.localeCompare(`${b.s!.session!.date}${b.s!.session!.time}`))[0];
  const featured = pairs[0];

  const bell = (
    <Link href="/connections" aria-label={incoming.length ? `${incoming.length} ajakan baru` : "Ajakan belajar"} className="relative flex h-10 w-10 items-center justify-center rounded-full text-brand hover:bg-brand-soft">
      <Bell size={22} />
      {incoming.length > 0 && <span className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-danger ring-2 ring-canvas" />}
    </Link>
  );

  return (
    <AppShell me={me.id} logo action={bell} title={`Halo, ${firstName(me.fullName)}!`} subtitle="Apa study mood kamu hari ini?">
      <MoodPicker me={me} />
      <p className="mt-2.5 text-xs text-muted">
        {mood ? (
          <>
            <strong className="font-semibold text-brand">{moodOf(mood).label}</strong> · {moodOf(mood).hint}
          </>
        ) : (
          "Mood dipakai untuk menyusun rekomendasi dan Study Pact hari ini."
        )}
      </p>

      <div className="mt-5">
        <SearchField
          value={query}
          onChange={setQuery}
          onSubmit={() => router.push(`/discover${query.trim() ? `?q=${encodeURIComponent(query.trim())}` : ""}`)}
          placeholder="Cari teman, kampus, atau mata kuliah…"
        />
      </div>

      {incoming.length > 0 && (
        <Link href="/connections" className="mt-4 flex items-center gap-3 rounded-[18px] border border-accent/40 bg-surface px-4 py-3 text-sm font-semibold text-brand">
          <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-danger" />
          <span className="flex-1">
            {incoming.length === 1
              ? `${firstName(people[incoming[0].requesterId]?.fullName ?? "Seseorang")} mengajakmu belajar bareng`
              : `${incoming.length} ajakan belajar menunggu jawabanmu`}
          </span>
          <ChevronRight size={18} />
        </Link>
      )}

      {!loaded ? (
        <Skeleton className="mt-6 h-56 rounded-[24px]" />
      ) : (
        featured && (
          <section className="mt-6">
            <SectionTitle>Streak belajar</SectionTitle>
            <PairCard pair={featured} big />
          </section>
        )
      )}

      {upcoming && (
        <section className="mt-6">
          <SectionTitle>Sesi berikutnya</SectionTitle>
          <Link href={`/chat/${upcoming.pair.conn.id}`} className="block">
            <Card className="flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-accent-soft text-brand">
                <CalendarClock size={22} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-brand">{upcoming.s!.session!.topic}</p>
                <p className="truncate text-[13px] text-muted">
                  {fmtDay(upcoming.s!.session!.date)}, {upcoming.s!.session!.time} · bersama {firstName(upcoming.pair.other?.fullName ?? "")}
                </p>
                <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted">
                  {upcoming.s!.session!.mode === "online" ? <Video size={13} /> : <MapPin size={13} />}
                  {upcoming.s!.session!.mode === "online" ? "Online" : upcoming.s!.session!.place}
                </p>
              </div>
              {!agreedBy(upcoming.s!, upcoming.pair.msgs).has(me.id) && (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-accent-soft px-2.5 py-1 text-[11px] font-semibold text-accent-ink">
                  <Handshake size={12} /> Cek pact
                </span>
              )}
            </Card>
          </Link>
        </section>
      )}

      <section className="stagger mt-6 space-y-3">
        <SectionTitle>Cari teman belajar</SectionTitle>
        <Feature i={1} href="/discover" icon={<MatchIcon size={28} />} title="Rekomendasi teman" body="Diurutkan dari kebiasaan, jadwal, dan mood hari ini" />
        <Feature i={2} href="/discover?scope=kampus" icon={<Radar size={26} />} title="Teman di sekitarmu" body="Satu kampus atau satu kota, tanpa lokasi persis" />
        <Feature i={3} href="/mood" icon={<MoodMondy mood={mood ?? "fokus"} size={40} lazy />} title="Teman satu mood" body="Cari yang study mood-nya sama hari ini" />
      </section>
    </AppShell>
  );
}

export default function HomePage() {
  return <RequireProfile>{(me) => <Home me={me} />}</RequireProfile>;
}
