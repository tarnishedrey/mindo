"use client";

import { Ban, CheckCircle2, Flag, MoreHorizontal } from "lucide-react";
import { useState } from "react";
import { getRepo, RepoError } from "@/lib/data";
import { firstName } from "@/lib/format";
import { drop, stale } from "@/lib/store";
import type { ReportReason } from "@/lib/types";
import { Button, ErrorNote, ListRow, Sheet, Textarea, cx } from "./ui";

export const reasons: { key: ReportReason; label: string }[] = [
  { key: "spam", label: "Spam atau promosi" },
  { key: "pelecehan", label: "Pelecehan atau perundungan" },
  { key: "tidak_pantas", label: "Pesan atau konten tidak pantas" },
  { key: "palsu", label: "Akun palsu atau bukan mahasiswa" },
  { key: "lainnya", label: "Lainnya" },
];

type View = "menu" | "report" | "block" | "done";

export function SafetyMenu({ userId, name, onBlocked }: { userId: string; name: string; onBlocked: () => void }) {
  const [view, setView] = useState<View | null>(null);
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [details, setDetails] = useState("");
  const [alsoBlock, setAlsoBlock] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const first = firstName(name);

  const leave = (text: string) => {
    drop("profiles");
    drop(`p:${userId}`);
    stale("conns");
    stale("activity");
    try {
      sessionStorage.setItem("mindo-flash", text);
    } catch {
    }
    onBlocked();
  };

  const close = () => {
    setView(null);
    setReason(null);
    setDetails("");
    setError("");
  };

  async function run(fn: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await fn();
    } catch (e) {
      setError(e instanceof RepoError ? e.message : "Terjadi kesalahan. Coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  const sendReport = () =>
    run(async () => {
      await getRepo().report(userId, reason!, details);
      if (!alsoBlock) return setView("done");
      await getRepo().block(userId);
      leave(`Laporan terkirim dan ${first} sudah diblokir.`);
    });

  const block = () =>
    run(async () => {
      await getRepo().block(userId);
      leave(`${first} sudah diblokir.`);
    });

  return (
    <>
      <button
        type="button"
        onClick={() => setView("menu")}
        aria-label={`Opsi untuk ${first}`}
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-brand hover:bg-brand-soft"
      >
        <MoreHorizontal size={22} />
      </button>

      {view === "menu" && (
        <Sheet title={first} subtitle="Bantu jaga Mindo tetap aman dan nyaman." onClose={close}>
          <div className="mb-4 divide-y divide-line border-y border-line">
            <ListRow icon={<Flag size={22} />} title={`Laporkan ${first}`} subtitle="Laporan bersifat rahasia" onClick={() => setView("report")} />
            <ListRow icon={<Ban size={22} />} title={`Blokir ${first}`} subtitle="Dia tidak bisa melihat atau menghubungimu" tone="danger" onClick={() => setView("block")} />
          </div>
        </Sheet>
      )}

      {view === "report" && (
        <Sheet title={`Laporkan ${first}`} subtitle={`Laporan bersifat rahasia. ${first} tidak diberi tahu.`} onClose={close}>
          <p className="text-sm font-semibold text-brand">Apa yang terjadi?</p>
          <div className="mt-2 space-y-2" role="radiogroup" aria-label="Alasan laporan">
            {reasons.map((r) => (
              <button
                key={r.key}
                type="button"
                role="radio"
                aria-checked={reason === r.key}
                onClick={() => setReason(r.key)}
                className={cx(
                  "flex min-h-12 w-full items-center gap-3 rounded-[14px] border px-4 text-left text-sm font-medium transition-colors",
                  reason === r.key ? "border-brand bg-accent-soft text-brand" : "border-line text-ink hover:border-brand",
                )}
              >
                <span className={cx("flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2", reason === r.key ? "border-brand" : "border-line")}>
                  {reason === r.key && <span className="h-2.5 w-2.5 rounded-full bg-brand" />}
                </span>
                {r.label}
              </button>
            ))}
          </div>
          <label className="mt-4 block">
            <span className="mb-1.5 block text-sm font-semibold text-brand">Ceritakan singkat (opsional)</span>
            <Textarea value={details} maxLength={500} onChange={(e) => setDetails(e.target.value)} placeholder="Contoh: mengirim tautan mencurigakan berkali-kali." />
          </label>
          <label className="mt-3 flex cursor-pointer items-center gap-3 text-sm text-ink">
            <input type="checkbox" checked={alsoBlock} onChange={(e) => setAlsoBlock(e.target.checked)} className="h-5 w-5 accent-[var(--color-brand)]" />
            Blokir {first} juga
          </label>
          <div className="mb-4 mt-5 space-y-3">
            <ErrorNote>{error}</ErrorNote>
            <Button block variant="destructive" disabled={!reason || busy} onClick={() => void sendReport()}>
              <Flag size={17} /> Kirim laporan
            </Button>
          </div>
        </Sheet>
      )}

      {view === "block" && (
        <Sheet title={`Blokir ${first}?`} onClose={close}>
          <ul className="space-y-2.5 text-sm text-ink">
            <li className="flex gap-2.5">
              <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />
              {first} tidak bisa melihat profilmu atau mengirim ajakan belajar.
            </li>
            <li className="flex gap-2.5">
              <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />
              Chat dan streak kalian ditutup.
            </li>
            <li className="flex gap-2.5">
              <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />
              {first} tidak diberi tahu. Kamu bisa membuka blokir dari Profile → Akun diblokir.
            </li>
          </ul>
          <div className="mb-4 mt-6 space-y-3">
            <ErrorNote>{error}</ErrorNote>
            <Button block variant="destructive" disabled={busy} onClick={() => void block()}>
              <Ban size={17} /> Blokir
            </Button>
            <Button block variant="secondary" onClick={close}>
              Batal
            </Button>
          </div>
        </Sheet>
      )}

      {view === "done" && (
        <Sheet title="Terima kasih" onClose={close}>
          <div className="flex flex-col items-center text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-ok-soft text-ok">
              <CheckCircle2 size={32} />
            </div>
            <p className="mt-3 text-[15px] text-ink">Laporanmu sudah kami terima dan akan ditinjau tim Mindo.</p>
          </div>
          <Button block className="mb-4 mt-6" onClick={close}>
            Selesai
          </Button>
        </Sheet>
      )}
    </>
  );
}
