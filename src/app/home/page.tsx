"use client";

import { CalendarClock, ChevronRight, Handshake, MapPin, UserPlus, Video } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { RequireProfile } from "@/components/AuthProvider";
import { Mondy } from "@/components/Mondy";
import { MoodPicker } from "@/components/MoodPicker";
import { PairCard } from "@/components/PairCard";
import { Avatar, ButtonLink, Card, ScoreRing, SectionTitle, Spinner } from "@/components/ui";
import { getRepo } from "@/lib/data";
import { firstName, fmtDay, fmtToday } from "@/lib/format";
import { usePairs } from "@/lib/hooks";
import { rank } from "@/lib/matching";
import { activeMood, moodLabel } from "@/lib/mood";
import { personalityOf, toVector } from "@/lib/quiz";
import { agreedBy, nextSession } from "@/lib/streak";
import type { Profile } from "@/lib/types";

function Home({ me }: { me: Profile }) {
  const { pairs, conns, people, otherOf, loaded } = usePairs(me.id);
  const [others, setOthers] = useState<Profile[] | null>(null);
  const mood = activeMood(me);

  useEffect(() => {
    getRepo().listProfiles().then(setOthers).catch(() => setOthers([]));
  }, []);

  const picks = useMemo(() => {
    if (!others) return [];
    const taken = new Set(conns.connections.map(otherOf));
    return rank(me, others, "kota").filter((m) => !taken.has(m.profile.id)).slice(0, 3);
  }, [me, others, conns.connections, otherOf]);

  const upcoming = pairs
    .map((p) => ({ pair: p, s: nextSession(p.msgs) }))
    .filter((x) => x.s)
    .sort((a, b) => `${a.s!.session!.date}${a.s!.session!.time}`.localeCompare(`${b.s!.session!.date}${b.s!.session!.time}`))[0];

  const featured = pairs[0];
  const incoming = conns.incoming;

  return (
    <AppShell me={me.id} title={`Halo, ${firstName(me.fullName)}`} subtitle={`${personalityOf(toVector(me.quizAnswers!)).name} · ${fmtToday()}`}>
      <section>
        <SectionTitle>{mood ? `Mood hari ini: ${moodLabel(mood)}` : "Mood belajarmu hari ini?"}</SectionTitle>
        <MoodPicker me={me} />
        <p className="mt-2 text-xs text-muted">Dipakai untuk menyusun ulang rekomendasi dan Study Pact hari ini.</p>
      </section>

      <section className="mt-6">
        {!loaded ? (
          <Spinner />
        ) : featured ? (
          <PairCard pair={featured} big />
        ) : (
          <Card className="flex items-center gap-4">
            <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-3xl bg-surface-2">
              <Mondy face="neutral" size={80} />
            </div>
            <div className="min-w-0">
              <p className="font-semibold">Mondy menunggu teman belajarmu</p>
              <p className="mt-1 text-[13px] text-muted">Setelah ajakanmu diterima, kalian merawat Mondy bersama lewat check-in harian.</p>
            </div>
          </Card>
        )}
      </section>

      {incoming.length > 0 && (
        <Link href="/connections" className="mt-4 flex items-center gap-3 rounded-2xl bg-accent-soft px-4 py-3 text-sm font-medium text-accent-ink">
          <UserPlus size={18} />
          <span className="flex-1">
            {incoming.length === 1
              ? `${firstName(people[incoming[0].requesterId]?.fullName ?? "Seseorang")} mengajakmu belajar bareng`
              : `${incoming.length} ajakan belajar menunggu jawabanmu`}
          </span>
          <ChevronRight size={18} />
        </Link>
      )}

      {upcoming && (
        <section className="mt-6">
          <SectionTitle>Sesi berikutnya</SectionTitle>
          <Link href={`/chat/${upcoming.pair.conn.id}`} className="block">
            <Card className="flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-brand">
                <CalendarClock size={22} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{upcoming.s!.session!.topic}</p>
                <p className="truncate text-[13px] text-muted">
                  {fmtDay(upcoming.s!.session!.date)}, {upcoming.s!.session!.time} · bersama {firstName(upcoming.pair.other?.fullName ?? "")}
                </p>
                <p className="mt-1 flex items-center gap-1.5 text-xs text-muted">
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

      {pairs.length > 1 && (
        <section className="mt-6">
          <SectionTitle action={<Link href="/mondy" className="text-xs font-semibold text-brand">Lihat semua</Link>}>Mondy lainnya</SectionTitle>
          <div className="space-y-3">
            {pairs.slice(1, 3).map((p) => (
              <PairCard key={p.conn.id} pair={p} />
            ))}
          </div>
        </section>
      )}

      <section className="mt-6">
        <SectionTitle action={<Link href="/discover" className="text-xs font-semibold text-brand">Lihat semua</Link>}>Cocok untukmu hari ini</SectionTitle>
        {!others && <Spinner label="Mencari teman belajar…" />}
        {others && picks.length === 0 && (
          <Card>
            <p className="text-sm text-muted">Belum ada rekomendasi baru di kotamu.</p>
            <div className="mt-3">
              <ButtonLink href="/discover" variant="secondary" size="sm">
                Cari di kampus lain
              </ButtonLink>
            </div>
          </Card>
        )}
        <div className="space-y-2">
          {picks.map((m) => (
            <Link key={m.profile.id} href={`/profile/${m.profile.id}`} className="block">
              <Card className="flex items-center gap-3 p-3">
                <Avatar name={m.profile.fullName} size={44} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{m.profile.fullName}</p>
                  <p className="truncate text-xs text-muted">{m.reasons[0] ?? m.profile.university}</p>
                </div>
                <ScoreRing score={m.score} size={48} />
              </Card>
            </Link>
          ))}
        </div>
      </section>
    </AppShell>
  );
}

export default function HomePage() {
  return <RequireProfile>{(me) => <Home me={me} />}</RequireProfile>;
}
