"use client";

import { Lightbulb } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { RequireProfile } from "@/components/AuthProvider";
import { Mondy } from "@/components/Mondy";
import { PairCard } from "@/components/PairCard";
import { ButtonLink, Card, SectionTitle, Skeleton } from "@/components/ui";
import { firstName } from "@/lib/format";
import { usePairs, type Pair } from "@/lib/hooks";
import { faceOf, xpRules, type Face } from "@/lib/streak";
import type { Profile } from "@/lib/types";

const faces: { face: Face; label: string }[] = [0, 1, 2, 3].map((n) => ({ face: faceOf(n), label: n === 3 ? "3+ hari" : `${n} hari` }));

const rules = [
  { xp: `+${xpRules.checkin}`, text: "Setiap check-in setelah belajar" },
  { xp: `+${xpRules.together}`, text: "Kalian berdua check-in di hari yang sama (streak +1)" },
  { xp: `+${xpRules.pact}`, text: "Bonus kalau kalian berdua menjalankan Study Pact" },
];

function topRules(pair: Pair) {
  const titles = new Map<string, string>();
  pair.msgs.forEach((m) => m.session?.pact?.forEach((r) => titles.set(r.id, r.title)));
  const counts = new Map<string, number>();
  pair.msgs.forEach((m) => m.kind === "checkin" && m.meta?.helpful?.forEach((id) => counts.set(id, (counts.get(id) ?? 0) + 1)));
  return [...counts.entries()]
    .filter(([id]) => titles.has(id))
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([id, n]) => ({ id, title: titles.get(id)!, n }));
}

function MondyPage({ me }: { me: Profile }) {
  const { pairs, loaded } = usePairs(me.id);
  const featured = pairs[0];
  const helped = featured ? topRules(featured) : [];

  return (
    <AppShell me={me.id} title="Mondy" subtitle="Peliharaan yang kamu rawat bersama teman belajar">
      {!loaded && <Skeleton className="h-64 rounded-[24px]" />}

      {loaded && !featured && (
        <Card className="flex flex-col items-center px-6 py-8 text-center">
          <Mondy face="neutral" size={140} className="animate-bob" />
          <p className="mt-4 text-lg font-bold">Belum ada Mondy</p>
          <p className="mt-1 text-sm text-muted">Setiap pasangan belajar punya satu Mondy. Ajak teman belajar dulu, lalu check-in setiap selesai belajar bareng.</p>
          <div className="mt-5">
            <ButtonLink href="/discover">Cari teman belajar</ButtonLink>
          </div>
        </Card>
      )}

      {featured && <PairCard pair={featured} big />}

      {helped.length > 0 && (
        <section className="mt-6">
          <SectionTitle>Yang paling membantu kamu dan {firstName(featured.other?.fullName ?? "")}</SectionTitle>
          <Card className="space-y-2.5">
            {helped.map((r) => (
              <div key={r.id} className="flex items-center gap-3">
                <Lightbulb size={16} className="shrink-0 text-accent" />
                <p className="flex-1 text-sm">{r.title}</p>
                <span className="text-xs text-muted">{r.n}× dipilih</span>
              </div>
            ))}
            <p className="border-t border-line pt-2.5 text-xs text-muted">Diambil dari check-in kalian. Aturan ini diutamakan di Study Pact berikutnya.</p>
          </Card>
        </section>
      )}

      {pairs.length > 1 && (
        <section className="mt-6">
          <SectionTitle>Mondy lainnya</SectionTitle>
          <div className="space-y-3">
            {pairs.slice(1).map((p) => (
              <PairCard key={p.conn.id} pair={p} />
            ))}
          </div>
        </section>
      )}

      <section className="mt-6">
        <SectionTitle>Cara Mondy tumbuh</SectionTitle>
        <Card>
          <ul className="space-y-2.5">
            {rules.map((r) => (
              <li key={r.text} className="flex items-start gap-3 text-sm">
                <span className="w-12 shrink-0 rounded-full bg-accent-soft py-0.5 text-center text-xs font-bold text-accent-ink">{r.xp}</span>
                {r.text}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-muted">Level naik setiap {xpRules.perLevel} XP. Streak putus kalau sehari terlewat tanpa check-in berdua.</p>
          <div className="mt-4 grid grid-cols-4 gap-2 border-t border-line pt-4">
            {faces.map(({ face, label }) => (
              <div key={face} className="flex flex-col items-center gap-1">
                <Mondy face={face} size={48} lazy />
                <span className="text-[11px] text-muted">{label}</span>
              </div>
            ))}
          </div>
        </Card>
      </section>
    </AppShell>
  );
}

export default function Page() {
  return <RequireProfile>{(me) => <MondyPage me={me} />}</RequireProfile>;
}
