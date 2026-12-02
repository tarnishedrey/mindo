"use client";

import { BookOpen, GraduationCap, Handshake, MapPin } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { BackButton, PlainShell } from "@/components/AppShell";
import { RequireProfile } from "@/components/AuthProvider";
import { ConnectButton } from "@/components/ConnectButton";
import { HabitBars } from "@/components/HabitBars";
import { PactRules } from "@/components/Pact";
import { SafetyMenu } from "@/components/Safety";
import { ScheduleGrid } from "@/components/ScheduleGrid";
import { Avatar, Card, EmptyState, ScoreRing, Skeleton, Tag } from "@/components/ui";
import { useConns, useProfile } from "@/lib/hooks";
import { moodWeight, scoreMatch, weights } from "@/lib/matching";
import { activeMood, moodLabel } from "@/lib/mood";
import { suggestPact } from "@/lib/pact";
import { personalityOf, toVector } from "@/lib/quiz";
import type { Profile } from "@/lib/types";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-6">
      <h2 className="mb-3 text-sm font-semibold text-ink">{title}</h2>
      {children}
    </section>
  );
}

function Bar({ label, value, weight }: { label: string; value: number; weight: number }) {
  return (
    <div>
      <div className="flex justify-between text-xs">
        <span className="font-medium text-ink">{label}</span>
        <span className="text-muted">
          {Math.round(value * 100)}% · bobot {Math.round(weight * 100)}%
        </span>
      </div>
      <div className="mt-1.5 h-2 rounded-full bg-surface-2">
        <div className="h-2 rounded-full bg-brand" style={{ width: `${value * 100}%` }} />
      </div>
    </div>
  );
}

function ProfileSkeleton() {
  return (
    <PlainShell>
      <div className="flex flex-col items-center px-5 pt-16" role="status" aria-label="Memuat profil">
        <Skeleton className="h-24 w-24 rounded-full" />
        <Skeleton className="mt-4 h-6 w-48 rounded-full" />
        <Skeleton className="mt-2 h-4 w-56 rounded-full" />
        <Skeleton className="mt-6 h-40 w-full rounded-[20px]" />
      </div>
    </PlainShell>
  );
}

function ProfileView({ me }: { me: Profile }) {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const { profile: found, ready } = useProfile(id === me.id ? "" : id);
  const other = id === me.id ? me : found;
  const conns = useConns(me.id);

  if (!other && !ready) return <ProfileSkeleton />;
  if (!other) return <EmptyState title="Profil tidak ditemukan" body="Mungkin akunnya sudah dihapus." />;

  const match = scoreMatch(me, other);
  const isMe = other.id === me.id;
  const first = other.fullName.split(" ")[0];
  const theirMood = activeMood(other);
  const pact =
    match && !isMe && other.quizAnswers
      ? suggestPact(
          { name: me.fullName, answers: me.quizAnswers!, mood: activeMood(me) },
          { name: other.fullName, answers: other.quizAnswers, mood: theirMood },
          match.sharedSlots,
        )
      : [];
  const scale = match?.parts.mood === null ? 1 : 1 - moodWeight;

  return (
    <PlainShell>
      <header className="flex items-center justify-between px-5 pt-5">
        <BackButton />
        <div className="flex items-center gap-2">
          {other.isSample && <Tag>Contoh</Tag>}
          {!isMe && <SafetyMenu userId={other.id} name={other.fullName} onBlocked={() => router.replace("/discover")} />}
        </div>
      </header>

      <div className="flex-1 px-5 pb-32 pt-2">
        <section className="flex flex-col items-center text-center">
          <div className="relative">
            <Avatar name={other.fullName} size={96} />
            {match && !isMe && (
              <div className="absolute -bottom-2 -right-7 rounded-full bg-canvas p-0.5">
                <ScoreRing score={match.score} size={46} />
              </div>
            )}
          </div>
          <h1 className="mt-4 text-2xl font-bold leading-tight">{other.fullName}</h1>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-ink">
            <GraduationCap size={15} className="text-brand" /> {other.studyProgram || "Mahasiswa"} · tahun ke-{other.year}
          </p>
          <p className="flex items-center gap-1.5 text-sm text-muted">
            <MapPin size={15} className="text-brand" /> {other.university}, {other.city}
          </p>
          <div className="mt-3 flex flex-wrap justify-center gap-1.5">
            {other.quizAnswers && <Tag tone="brand">{personalityOf(toVector(other.quizAnswers)).name}</Tag>}
            {theirMood && <Tag tone="accent">{moodLabel(theirMood)}</Tag>}
          </div>
          {other.bio && <p className="mt-4 text-[15px] leading-relaxed text-ink">{other.bio}</p>}
        </section>

        {match && !isMe && (
          <Section title="Kenapa kalian cocok">
            <Card className="space-y-4">
              <Bar label="Kebiasaan belajar" value={match.parts.habits} weight={weights.habits * scale} />
              <Bar label="Waktu luang" value={match.parts.schedule} weight={weights.schedule * scale} />
              <Bar label="Mata kuliah" value={match.parts.courses} weight={weights.courses * scale} />
              {match.parts.mood !== null && <Bar label="Mood hari ini" value={match.parts.mood} weight={moodWeight} />}
              {match.reasons.length > 0 && (
                <ul className="space-y-1 border-t border-line pt-3">
                  {match.reasons.map((r) => (
                    <li key={r} className="flex gap-2 text-[13px] text-muted">
                      <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />
                      {r}
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </Section>
        )}

        {pact.length > 0 && (
          <Section title={`Kalau belajar bareng ${first}`}>
            <Card>
              <p className="mb-3 flex items-center gap-1.5 text-xs font-semibold text-ink">
                <Handshake size={14} className="text-accent" /> Usulan Study Pact dari Mindo
              </p>
              <PactRules rules={pact} />
              <p className="mt-3 border-t border-line pt-3 text-xs text-muted">Pact ini muncul saat kalian membuat ajakan sesi belajar, dan bisa diubah sebelum disetujui.</p>
            </Card>
          </Section>
        )}

        {other.quizAnswers && (
          <Section title="Cara belajar">
            <Card>
              <HabitBars mine={toVector(me.quizAnswers!)} other={isMe ? undefined : toVector(other.quizAnswers)} otherName={first} />
            </Card>
          </Section>
        )}

        <Section title={`Waktu luang ${first}`}>
          <Card>
            <ScheduleGrid value={other.availability} highlight={isMe ? [] : match?.sharedSlots} />
            {!isMe && match && match.sharedSlots.length > 0 && (
              <p className="mt-3 flex items-center gap-2 text-xs text-muted">
                <span className="h-3 w-3 rounded bg-accent" /> Waktu luang yang sama denganmu
              </p>
            )}
          </Card>
        </Section>

        {other.courses.length > 0 && (
          <Section title="Mata kuliah">
            <div className="flex flex-wrap gap-2">
              {other.courses.map((c) => (
                <Tag key={c} tone={match?.sharedCourses.includes(c) ? "accent" : "neutral"}>
                  <BookOpen size={12} className="mr-1" /> {c}
                </Tag>
              ))}
            </div>
          </Section>
        )}
      </div>

      {!isMe && (
        <div className="pb-safe fixed inset-x-0 bottom-0 border-t border-line bg-surface/95 px-4 pt-3 backdrop-blur">
          <div className="mx-auto max-w-md">
            <ConnectButton otherId={other.id} state={conns.stateWith(other.id)} connection={conns.withUser(other.id)} onChange={conns.reload} />
          </div>
        </div>
      )}
    </PlainShell>
  );
}

export default function ProfilePage() {
  return <RequireProfile>{(me) => <ProfileView me={me} />}</RequireProfile>;
}
