"use client";

import { Check, Flame, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { AppShell } from "@/components/AppShell";
import { RequireProfile } from "@/components/AuthProvider";
import { MondyWave } from "@/components/Mondy";
import { Avatar, Button, ButtonLink, EmptyState, ListSkeleton, SectionTitle, Tag, order } from "@/components/ui";
import { getRepo } from "@/lib/data";
import { usePairs } from "@/lib/hooks";
import { scoreMatch } from "@/lib/matching";
import type { Connection, Profile } from "@/lib/types";

const row = "flex items-center gap-3.5 rounded-[20px] bg-surface-2 px-4 py-3";

function Connections({ me }: { me: Profile }) {
  const { pairs, conns, people, otherOf, loaded } = usePairs(me.id);
  const { connections, reload, incoming } = conns;
  const [busy, setBusy] = useState<string | null>(null);
  const sent = connections.filter((c) => c.status === "pending" && c.requesterId === me.id);

  async function respond(c: Connection, accept: boolean) {
    setBusy(c.id);
    try {
      await getRepo().respond(c.id, accept);
      await reload();
    } finally {
      setBusy(null);
    }
  }

  const Person = ({ c }: { c: Connection }) => {
    const p = people[otherOf(c)];
    const score = p ? scoreMatch(me, p)?.score : undefined;
    return (
      <Link href={`/profile/${otherOf(c)}`} className="flex min-w-0 flex-1 items-center gap-3.5">
        <Avatar name={p?.fullName ?? "?"} size={44} />
        <span className="min-w-0">
          <span className="flex items-center gap-2">
            <span className="truncate font-semibold text-brand">{p?.fullName ?? "Memuat…"}</span>
            {p?.isSample && <Tag>Contoh</Tag>}
          </span>
          <span className="block truncate text-xs text-muted">
            {p?.university}
            {score !== undefined && ` · ${score}% cocok`}
          </span>
        </span>
      </Link>
    );
  };

  return (
    <AppShell me={me.id} title="Chat" subtitle="Ayo mulai ngobrol dengan teman belajarmu!">
      {!loaded && <ListSkeleton rows={4} />}
      {loaded && connections.length === 0 && (
        <EmptyState
          art={<MondyWave width={180} />}
          title="Belum ada teman belajar"
          body="Cari mahasiswa yang cocok, lalu kirim ajakan belajar."
          action={<ButtonLink href="/discover">Cari teman belajar</ButtonLink>}
        />
      )}

      {incoming.length > 0 && (
        <section className="mb-6">
          <SectionTitle>Ajakan masuk · {incoming.length}</SectionTitle>
          <ul className="stagger space-y-2.5">
            {incoming.map((c, i) => (
              <li key={c.id} className={row} style={order(i)}>
                <Person c={c} />
                <div className="flex gap-1.5">
                  <Button variant="danger" size="icon" className="rounded-full" aria-label="Tolak" disabled={busy === c.id} onClick={() => respond(c, false)}>
                    <X size={18} />
                  </Button>
                  <Button size="icon" className="rounded-full" aria-label="Terima" disabled={busy === c.id} onClick={() => respond(c, true)}>
                    <Check size={18} />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {pairs.length > 0 && (
        <section className="mb-6">
          <SectionTitle>Teman belajar · {pairs.length}</SectionTitle>
          <ul className="stagger space-y-2.5">
            {pairs.map((p, i) => (
              <li key={p.conn.id} style={order(i)}>
                <Link href={`/chat/${p.conn.id}`} className={`${row} press hover:bg-brand-soft`}>
                  <Avatar name={p.other?.fullName ?? "?"} size={44} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5">
                      <span className="truncate font-semibold text-brand">{p.other?.fullName ?? "Memuat…"}</span>
                      {p.stats.streak > 0 && (
                        <span className="inline-flex shrink-0 items-center gap-0.5 text-xs font-bold text-accent-ink" aria-label={`Streak ${p.stats.streak} hari`}>
                          <Flame size={13} className="fill-accent text-accent" />
                          {p.stats.streak}
                        </span>
                      )}
                      {p.other?.isSample && <Tag>Contoh</Tag>}
                    </span>
                    <span className="block truncate text-xs text-muted">
                      {p.stats.meToday ? (p.stats.otherToday ? "Sudah check-in berdua hari ini" : "Menunggu dia check-in") : "Belum check-in hari ini"}
                    </span>
                  </span>
                  {!p.stats.meToday && <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-accent" aria-label="Perlu check-in" />}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {sent.length > 0 && (
        <section>
          <SectionTitle>Menunggu balasan · {sent.length}</SectionTitle>
          <ul className="stagger space-y-2.5">
            {sent.map((c, i) => (
              <li key={c.id} className={row} style={order(i)}>
                <Person c={c} />
                <Tag>Terkirim</Tag>
              </li>
            ))}
          </ul>
        </section>
      )}
    </AppShell>
  );
}

export default function ConnectionsPage() {
  return <RequireProfile>{(me) => <Connections me={me} />}</RequireProfile>;
}
