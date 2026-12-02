"use client";

import { MapPin, Sparkles } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { RequireProfile } from "@/components/AuthProvider";
import { ConnectButton } from "@/components/ConnectButton";
import { DemoNotice } from "@/components/DemoNotice";
import { Avatar, Card, EmptyState, ErrorNote, ListSkeleton, ScoreRing, SearchField, Segmented, Spinner, Tag } from "@/components/ui";
import { firstName } from "@/lib/format";
import { useConns, useProfileList } from "@/lib/hooks";
import { normalize, rank, type Scope } from "@/lib/matching";
import { activeMood, moodLabel } from "@/lib/mood";
import { personalityOf, toVector } from "@/lib/quiz";
import type { Profile } from "@/lib/types";

const scopes: { key: Scope; label: string }[] = [
  { key: "kampus", label: "Kampusku" },
  { key: "kota", label: "Kotaku" },
  { key: "semua", label: "Semua" },
];

const matches = (p: Profile, q: string) =>
  [p.fullName, p.university, p.studyProgram, p.city, ...p.courses].some((x) => normalize(x).includes(q));

function Discover({ me }: { me: Profile }) {
  const params = useSearchParams();
  const { profiles: others, error: loadError } = useProfileList();
  const error = loadError ? "Daftar mahasiswa gagal dimuat. Periksa koneksi internetmu." : "";
  const [query, setQuery] = useState(params.get("q") ?? "");
  const [scope, setScope] = useState<Scope>((params.get("scope") as Scope) || (params.get("q") ? "semua" : "kota"));
  const conns = useConns(me.id);
  const mood = activeMood(me);

  const list = useMemo(() => {
    if (!others) return [];
    const q = normalize(query);
    return rank(me, others, scope).filter((m) => !q || matches(m.profile, q));
  }, [me, others, scope, query]);

  const where = scope === "kampus" ? me.university : scope === "kota" ? `Kampus di ${me.city}` : "Seluruh Indonesia";

  return (
    <AppShell me={me.id} title="Cari teman belajar" subtitle={`Untuk ${firstName(me.fullName)} · ${personalityOf(toVector(me.quizAnswers!)).name}`}>
      <SearchField value={query} onChange={setQuery} placeholder="Cari nama, kampus, atau mata kuliah…" />
      <div className="mt-4">
        <Segmented label="Jangkauan" options={scopes} value={scope} onChange={setScope} />
      </div>
      <p className="mt-3 flex items-center gap-1.5 text-xs text-muted">
        <MapPin size={13} className="shrink-0" />
        <span className="truncate">{where} · diurutkan dari yang paling cocok</span>
      </p>
      {!mood && (
        <Link href="/home" className="mt-3 flex items-center gap-2 rounded-[16px] bg-accent-soft px-4 py-2.5 text-[13px] text-brand">
          <Sparkles size={16} className="shrink-0" />
          <span className="flex-1">Pilih study mood hari ini supaya rekomendasi lebih pas</span>
          <span className="text-xs font-bold">Pilih</span>
        </Link>
      )}

      <div className="mt-4 space-y-3">
        <ErrorNote>{error}</ErrorNote>
        {!others && !error && <ListSkeleton rows={3} tall />}
        {others && list.length === 0 && (
          <EmptyState
            title={query ? "Tidak ada yang cocok dengan pencarian" : "Belum ada yang cocok di sini"}
            body={query ? "Coba kata kunci lain atau perluas jangkauan." : "Coba perluas jangkauan pencarian."}
          />
        )}
        {list.map((m, i) => {
          const p = m.profile;
          const theirMood = activeMood(p);
          return (
            <div key={p.id} className="animate-rise" style={{ animationDelay: `${Math.min(i, 8) * 45}ms` }}>
              <Card>
                <Link href={`/profile/${p.id}`} className="flex gap-3">
                  <Avatar name={p.fullName} size={48} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate font-bold text-brand">{p.fullName}</p>
                      {p.isSample && <Tag>Contoh</Tag>}
                    </div>
                    <p className="truncate text-xs text-muted">
                      {p.studyProgram || "Mahasiswa"} · {p.university}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <Tag tone="brand">{personalityOf(toVector(p.quizAnswers!)).name}</Tag>
                      {theirMood && <Tag tone="accent">{moodLabel(theirMood)}</Tag>}
                    </div>
                  </div>
                  <ScoreRing score={m.score} size={60} />
                </Link>
                {m.reasons.length > 0 && (
                  <ul className="mt-3 space-y-1.5 border-t border-line pt-3">
                    {m.reasons.slice(0, 2).map((r) => (
                      <li key={r} className="flex gap-2 text-[13px] text-ink">
                        <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />
                        {r}
                      </li>
                    ))}
                  </ul>
                )}
                <div className="mt-3 flex justify-end">
                  <ConnectButton compact otherId={p.id} state={conns.stateWith(p.id)} connection={conns.withUser(p.id)} onChange={conns.reload} />
                </div>
              </Card>
            </div>
          );
        })}
        {others && list.length > 0 && (
          <div className="pt-3">
            <DemoNotice />
          </div>
        )}
      </div>
    </AppShell>
  );
}

export default function DiscoverPage() {
  return (
    <Suspense fallback={<Spinner />}>
      <RequireProfile>{(me) => <Discover me={me} />}</RequireProfile>
    </Suspense>
  );
}
