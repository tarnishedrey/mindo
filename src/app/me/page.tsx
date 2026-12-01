"use client";

import { Ban, BookOpen, CalendarDays, LogOut, Pencil, RotateCcw, Sparkles } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { RequireProfile } from "@/components/AuthProvider";
import { HabitBars } from "@/components/HabitBars";
import { MondyIcon } from "@/components/icons";
import { MoodMondy } from "@/components/Mondy";
import { Avatar, ButtonLink, Card, ListRow, SectionTitle, Tag } from "@/components/ui";
import { getRepo } from "@/lib/data";
import { resetDemo } from "@/lib/data/demoRepo";
import { activeMood, moodOf } from "@/lib/mood";
import { isLegacy, personalityOf, toVector } from "@/lib/quiz";
import type { Profile } from "@/lib/types";

function Me({ me }: { me: Profile }) {
  const router = useRouter();
  const repo = getRepo();
  const v = toVector(me.quizAnswers!);
  const p = personalityOf(v);
  const mood = activeMood(me);

  async function logout() {
    await repo.signOut();
    router.replace("/");
  }

  function reset() {
    if (!window.confirm("Hapus semua data demo di browser ini dan mulai dari awal?")) return;
    resetDemo();
    window.location.href = "/";
  }

  return (
    <AppShell me={me.id} title="Profile">
      <section className="flex flex-col items-center text-center">
        <div className="relative">
          <Avatar name={me.fullName} size={112} />
          <Link
            href="/onboarding?edit=profile"
            aria-label="Edit profil"
            className="absolute bottom-1 right-1 flex h-9 w-9 items-center justify-center rounded-full border-2 border-canvas bg-brand text-white"
          >
            <Pencil size={15} />
          </Link>
          {mood && (
            <Link href="/home" aria-label={`Mood hari ini: ${moodOf(mood).label}`} className="absolute -right-24 -top-3 flex items-end">
              <span className="mb-1 mr-1 flex flex-col items-center gap-1" aria-hidden>
                <span className="h-2 w-2 rounded-full bg-accent-soft" />
              </span>
              <span className="flex flex-col items-center rounded-[18px] bg-accent-soft px-2.5 pb-1.5 pt-2">
                <MoodMondy mood={mood} size={44} />
                <span className="mt-0.5 text-[9px] font-extrabold uppercase tracking-wide text-brand">{moodOf(mood).short}</span>
              </span>
            </Link>
          )}
        </div>
        <h2 className="mt-4 text-2xl font-bold">{me.fullName}</h2>
        <p className="mt-1 text-[15px] text-ink">{me.university}</p>
        <p className="text-sm text-muted">
          {me.studyProgram || "Mahasiswa"} · Tahun ke-{me.year} · {me.city}
        </p>
        <div className="mt-4">
          <ButtonLink href="/onboarding?edit=profile" variant="secondary" size="sm">
            <Pencil size={14} /> Edit profil
          </ButtonLink>
        </div>
      </section>

      {isLegacy(me.quizAnswers!) && (
        <Link href="/onboarding?edit=quiz" className="mt-6 block rounded-[18px] bg-accent-soft px-4 py-3 text-[13px] text-brand">
          <strong>Kuis sekarang 10 soal</strong> dengan dimensi baru Ritme sesi. Ulangi kuis supaya rekomendasi dan Study Pact lebih tepat.
        </Link>
      )}

      <nav className="mt-6 divide-y divide-line border-y border-line" aria-label="Pengaturan profil">
        <ListRow icon={<Sparkles size={22} />} title="Study personality" subtitle={`${p.name} · ulangi kuis`} href="/onboarding?edit=quiz" />
        <ListRow icon={<CalendarDays size={22} />} title="Waktu luang" subtitle={`${me.availability.length} waktu dipilih`} href="/onboarding?edit=schedule" />
        <ListRow icon={<BookOpen size={22} />} title="Mata kuliah" subtitle={me.courses.length ? me.courses.join(", ") : "Belum diisi"} href="/onboarding?edit=profile" />
        <ListRow icon={<MondyIcon size={22} />} title="Mondy dan streak" subtitle="Lihat perkembangan kalian" href="/mondy" />
        <ListRow icon={<Ban size={22} />} title="Akun diblokir" subtitle="Atur siapa yang tidak bisa menghubungimu" href="/me/blocked" />
        <ListRow icon={<LogOut size={22} />} title="Keluar" tone="danger" onClick={() => void logout()} />
        {repo.mode === "demo" && <ListRow icon={<RotateCcw size={22} />} title="Reset data demo" tone="danger" onClick={reset} />}
      </nav>

      <section className="mt-6">
        <SectionTitle>Cara belajarmu</SectionTitle>
        <Card>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <Tag tone="brand">{p.name}</Tag>
          </div>
          <p className="mb-4 text-sm text-muted">{p.description}</p>
          <HabitBars mine={v} />
        </Card>
      </section>
    </AppShell>
  );
}

export default function MePage() {
  return <RequireProfile>{(me) => <Me me={me} />}</RequireProfile>;
}
