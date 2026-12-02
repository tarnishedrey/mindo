"use client";

import { Ban } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { RequireProfile } from "@/components/AuthProvider";
import { Avatar, Button, EmptyState, ErrorNote, Sheet, Spinner } from "@/components/ui";
import { getRepo, RepoError } from "@/lib/data";
import { firstName } from "@/lib/format";
import { drop, stale } from "@/lib/store";
import type { BlockedUser, Profile } from "@/lib/types";

function Blocked({ me }: { me: Profile }) {
  const [list, setList] = useState<BlockedUser[] | null>(null);
  const [target, setTarget] = useState<BlockedUser | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      setList(await getRepo().listBlocked());
    } catch (e) {
      setError(e instanceof RepoError ? e.message : "Daftar blokir gagal dimuat.");
      setList([]);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function unblock() {
    if (!target) return;
    setBusy(true);
    setError("");
    try {
      await getRepo().unblock(target.id);
      drop("profiles");
      drop(`p:${target.id}`);
      stale("conns");
      setTarget(null);
      await load();
    } catch (e) {
      setError(e instanceof RepoError ? e.message : "Gagal membuka blokir.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AppShell me={me.id} back="/me" title="Akun diblokir" subtitle="Mereka tidak bisa melihat profilmu, mengirim ajakan, atau chat denganmu.">
      <ErrorNote>{error}</ErrorNote>
      {!list && <Spinner />}
      {list?.length === 0 && (
        <EmptyState
          art={
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-accent-soft text-brand">
              <Ban size={28} />
            </span>
          }
          title="Tidak ada akun yang diblokir"
          body="Kamu bisa memblokir seseorang dari profil atau chat mereka."
        />
      )}
      <ul className="space-y-2.5">
        {list?.map((u) => (
          <li key={u.id} className="flex items-center gap-3.5 rounded-[20px] bg-surface-2 px-4 py-3">
            <Avatar name={u.fullName} size={44} />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold text-brand">{u.fullName}</span>
              <span className="block truncate text-xs text-muted">{u.university}</span>
            </span>
            <Button size="sm" variant="secondary" onClick={() => setTarget(u)}>
              Buka blokir
            </Button>
          </li>
        ))}
      </ul>

      {target && (
        <Sheet title={`Buka blokir ${firstName(target.fullName)}?`} onClose={() => setTarget(null)}>
          <p className="text-sm text-ink">
            Kalian bisa saling menemukan dan mengajak belajar lagi. Riwayat chat dan streak kalian yang lama tidak dikembalikan.
          </p>
          <div className="mb-4 mt-6 space-y-3">
            <Button block disabled={busy} onClick={() => void unblock()}>
              Buka blokir
            </Button>
            <Button block variant="secondary" onClick={() => setTarget(null)}>
              Batal
            </Button>
          </div>
        </Sheet>
      )}
    </AppShell>
  );
}

export default function Page() {
  return <RequireProfile>{(me) => <Blocked me={me} />}</RequireProfile>;
}
