"use client";

import { Check, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { AppShell } from "@/components/AppShell";
import { RequireProfile } from "@/components/AuthProvider";
import { Mondy } from "@/components/Mondy";
import { StreakChip } from "@/components/PairCard";
import { Avatar, Button, ButtonLink, Card, EmptyState, SectionTitle, Spinner, Tag } from "@/components/ui";
import { getRepo } from "@/lib/data";
import { usePairs } from "@/lib/hooks";
import { scoreMatch } from "@/lib/matching";
import type { Connection, Profile } from "@/lib/types";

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

  const Person = ({ c, note }: { c: Connection; note?: string }) => {
    const p = people[otherOf(c)];
    const score = p ? scoreMatch(me, p)?.score : undefined;
    return (
      <Link href={`/profile/${otherOf(c)}`} className="flex min-w-0 flex-1 items-center gap-3">
        <Avatar name={p?.fullName ?? "?"} size={44} />
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <p className="truncate font-semibold">{p?.fullName ?? "Memuat…"}</p>
            {p?.isSample && <Tag>Contoh</Tag>}
          </div>
          <p className="truncate text-xs text-muted">{note ?? `${p?.university ?? ""}${score !== undefined ? ` · ${score}% cocok` : ""}`}</p>
        </div>
      </Link>
    );
  };

  return (
    <AppShell me={me.id} title="Chat" subtitle="Teman belajar dan ajakan">
      {!loaded && <Spinner />}
      {loaded && connections.length === 0 && (
        <EmptyState
          title="Belum ada teman belajar"
          body="Cari mahasiswa yang cocok, lalu kirim ajakan belajar."
          action={<ButtonLink href="/discover">Cari teman belajar</ButtonLink>}
        />
      )}

      {incoming.length > 0 && (
        <section className="mb-6">
          <SectionTitle>Ajakan masuk · {incoming.length}</SectionTitle>
          <div className="space-y-2">
            {incoming.map((c) => (
              <Card key={c.id} className="flex items-center gap-3 p-3">
                <Person c={c} />
                <div className="flex gap-1.5">
                  <Button variant="danger" size="icon" aria-label="Tolak" disabled={busy === c.id} onClick={() => respond(c, false)}>
                    <X size={18} />
                  </Button>
                  <Button size="icon" aria-label="Terima" disabled={busy === c.id} onClick={() => respond(c, true)}>
                    <Check size={18} />
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </section>
      )}

      {pairs.length > 0 && (
        <section className="mb-6">
          <SectionTitle>Teman belajar · {pairs.length}</SectionTitle>
          <div className="space-y-2">
            {pairs.map((p) => (
              <Link key={p.conn.id} href={`/chat/${p.conn.id}`} className="block">
                <Card className="flex items-center gap-3 p-3">
                  <Avatar name={p.other?.fullName ?? "?"} size={44} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate font-semibold">{p.other?.fullName ?? "Memuat…"}</p>
                      {p.other?.isSample && <Tag>Contoh</Tag>}
                    </div>
                    <p className="truncate text-xs text-muted">
                      {p.stats.meToday ? (p.stats.otherToday ? "Sudah check-in berdua hari ini" : "Menunggu check-in dia") : "Belum check-in hari ini"}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <Mondy face={p.stats.face} size={30} />
                    <StreakChip streak={p.stats.streak} />
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      )}

      {sent.length > 0 && (
        <section>
          <SectionTitle>Menunggu balasan · {sent.length}</SectionTitle>
          <div className="space-y-2">
            {sent.map((c) => (
              <Card key={c.id} className="flex items-center gap-3 p-3">
                <Person c={c} />
                <Tag>Terkirim</Tag>
              </Card>
            ))}
          </div>
        </section>
      )}
    </AppShell>
  );
}

export default function ConnectionsPage() {
  return <RequireProfile>{(me) => <Connections me={me} />}</RequireProfile>;
}
