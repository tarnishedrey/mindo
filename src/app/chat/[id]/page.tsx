"use client";

import { ArrowLeft, CalendarPlus, Check, CheckCircle2, Handshake, MapPin, Send, Video } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { PlainShell } from "@/components/AppShell";
import { RequireProfile } from "@/components/AuthProvider";
import { Mondy } from "@/components/Mondy";
import { PactEditor, PactRules } from "@/components/Pact";
import { StreakChip } from "@/components/PairCard";
import { Avatar, Button, EmptyState, ErrorNote, Field, Input, Sheet, Spinner, Tag, cx } from "@/components/ui";
import { getRepo, RepoError } from "@/lib/data";
import type { MessageExtra } from "@/lib/data/repo";
import { firstName, fmtDay, fmtTime } from "@/lib/format";
import { useConns, useProfiles } from "@/lib/hooks";
import { overlap } from "@/lib/matching";
import { activeMood, todayKey } from "@/lib/mood";
import { suggestPact } from "@/lib/pact";
import { agreedBy, currentSession, helpfulRules, pairStats } from "@/lib/streak";
import type { Message, PactRule, Profile, StudySession } from "@/lib/types";

const comfortScale = ["Tidak nyaman", "Kurang", "Biasa", "Nyaman", "Sangat nyaman"];

function SessionCard({
  msg,
  msgs,
  me,
  other,
  onAgree,
  onCounter,
}: {
  msg: Message;
  msgs: Message[];
  me: string;
  other: string;
  onAgree: () => Promise<void>;
  onCounter: () => void;
}) {
  const s = msg.session!;
  const mine = msg.senderId === me;
  const agreed = agreedBy(msg, msgs);
  const both = agreed.size >= 2;
  const [busy, setBusy] = useState(false);
  const pact = s.pact ?? [];

  async function agree() {
    setBusy(true);
    try {
      await onAgree();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={cx("w-[19rem] max-w-full rounded-3xl border p-4", mine ? "border-brand/25 bg-brand-soft" : "border-line bg-surface")}>
      <p className="text-[11px] font-semibold uppercase tracking-wide text-brand">Ajakan sesi belajar</p>
      <p className="mt-1 font-semibold leading-snug text-ink">{s.topic}</p>
      <p className="mt-1.5 text-sm text-ink">
        {fmtDay(s.date)}, {s.time}
      </p>
      <p className="mt-0.5 flex items-center gap-1.5 text-[13px] text-muted">
        {s.mode === "online" ? <Video size={14} /> : <MapPin size={14} />}
        {s.mode === "online" ? "Online" : "Tatap muka"}
        {s.place && ` · ${s.place}`}
      </p>

      {pact.length > 0 && (
        <div className="mt-3 border-t border-line pt-3">
          <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-ink">
            <Handshake size={14} className="text-accent" /> Study Pact
          </p>
          <PactRules rules={pact} compact />
        </div>
      )}

      <div className="mt-3 border-t border-line pt-3">
        {both ? (
          <p className="flex items-center gap-1.5 text-xs font-semibold text-ok">
            <CheckCircle2 size={15} /> Disepakati kalian berdua
          </p>
        ) : agreed.has(me) ? (
          <p className="text-xs text-muted">Menunggu {other} setuju</p>
        ) : (
          <div className="flex gap-2">
            <Button size="sm" className="flex-1" onClick={() => void agree()} disabled={busy}>
              <Check size={15} /> Setuju
            </Button>
            <Button size="sm" variant="secondary" onClick={onCounter} disabled={busy}>
              Ubah
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

function SessionSheet({
  initial,
  suggested,
  author,
  onClose,
  onSend,
}: {
  initial?: StudySession;
  suggested: PactRule[];
  author: string;
  onClose: () => void;
  onSend: (s: StudySession) => Promise<void>;
}) {
  const tomorrow = new Date(Date.now() + 864e5);
  const [s, setS] = useState<StudySession>(
    initial ?? { topic: "", date: todayKey(tomorrow), time: "19:00", mode: "offline", place: "", pact: suggested },
  );
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof StudySession>(k: K, v: StudySession[K]) => setS((x) => ({ ...x, [k]: v }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await onSend({ ...s, topic: s.topic.trim(), place: s.place.trim() });
      onClose();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Sheet title={initial ? "Ajukan versi lain" : "Ajak sesi belajar"} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Materi">
          <Input required value={s.topic} onChange={(e) => set("topic", e.target.value)} placeholder="Contoh: Latihan soal limit Kalkulus" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Tanggal">
            <Input type="date" required min={todayKey()} value={s.date} onChange={(e) => set("date", e.target.value)} />
          </Field>
          <Field label="Jam">
            <Input type="time" required value={s.time} onChange={(e) => set("time", e.target.value)} />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Mode">
          {(["offline", "online"] as const).map((m) => (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={s.mode === m}
              onClick={() => set("mode", m)}
              className={cx(
                "flex h-12 items-center justify-center gap-2 rounded-2xl border text-sm font-medium",
                s.mode === m ? "border-brand bg-brand-soft text-brand-strong" : "border-line text-muted",
              )}
            >
              {m === "online" ? <Video size={16} /> : <MapPin size={16} />}
              {m === "online" ? "Online" : "Tatap muka"}
            </button>
          ))}
        </div>
        <Field label={s.mode === "online" ? "Link meeting (opsional)" : "Tempat"}>
          <Input
            required={s.mode === "offline"}
            value={s.place}
            onChange={(e) => set("place", e.target.value)}
            placeholder={s.mode === "online" ? "meet.google.com/…" : "Perpustakaan pusat lt. 2"}
          />
        </Field>
        <PactEditor suggested={suggested} value={s.pact ?? []} onChange={(v) => set("pact", v)} author={author} />
        <Button type="submit" block className="mb-4" disabled={busy}>
          Kirim ajakan
        </Button>
      </form>
    </Sheet>
  );
}

function CheckinSheet({
  session,
  onClose,
  onSend,
}: {
  session: Message | null;
  onClose: () => void;
  onSend: (comfort: number, followed: boolean | undefined, helpful: string[]) => Promise<void>;
}) {
  const pact = session?.session?.pact ?? [];
  const [comfort, setComfort] = useState(0);
  const [followed, setFollowed] = useState<"ya" | "sebagian" | "tidak" | null>(null);
  const [helpful, setHelpful] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const ready = comfort > 0 && (pact.length === 0 || followed !== null);

  async function submit() {
    setBusy(true);
    try {
      await onSend(comfort, pact.length ? followed === "ya" : undefined, helpful);
      onClose();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Sheet title="Check-in belajar hari ini" onClose={onClose}>
      <p className="text-sm font-medium">Seberapa nyaman belajar bareng tadi?</p>
      <div className="mt-2 grid grid-cols-5 gap-1.5" role="radiogroup" aria-label="Kenyamanan">
        {comfortScale.map((label, i) => (
          <button
            key={label}
            type="button"
            role="radio"
            aria-checked={comfort === i + 1}
            onClick={() => setComfort(i + 1)}
            className={cx(
              "flex flex-col items-center gap-1 rounded-2xl border px-1 py-2.5 text-[11px] leading-tight",
              comfort === i + 1 ? "border-brand bg-brand text-white" : "border-line text-muted hover:border-brand",
            )}
          >
            <span className="text-base font-bold">{i + 1}</span>
            {label}
          </button>
        ))}
      </div>

      {pact.length > 0 && (
        <>
          <p className="mt-5 text-sm font-medium">Study Pact &ldquo;{session!.session!.topic}&rdquo; dijalankan?</p>
          <div className="mt-2 grid grid-cols-3 gap-2" role="radiogroup" aria-label="Pact dijalankan">
            {(["ya", "sebagian", "tidak"] as const).map((v) => (
              <button
                key={v}
                type="button"
                role="radio"
                aria-checked={followed === v}
                onClick={() => setFollowed(v)}
                className={cx(
                  "h-10 rounded-2xl border text-sm font-medium capitalize",
                  followed === v ? "border-brand bg-brand-soft text-brand-strong" : "border-line text-muted",
                )}
              >
                {v}
              </button>
            ))}
          </div>
          <p className="mt-5 text-sm font-medium">Aturan yang paling membantu</p>
          <p className="text-xs text-muted">Boleh pilih lebih dari satu. Dipakai untuk menyusun pact berikutnya.</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {pact.map((r) => {
              const on = helpful.includes(r.id);
              return (
                <button
                  key={r.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setHelpful(on ? helpful.filter((x) => x !== r.id) : [...helpful, r.id])}
                  className={cx(
                    "rounded-full border px-3 py-1.5 text-left text-xs font-medium",
                    on ? "border-accent bg-accent-soft text-accent-ink" : "border-line text-muted",
                  )}
                >
                  {r.title}
                </button>
              );
            })}
          </div>
        </>
      )}

      <Button block className="mb-4 mt-6" disabled={!ready || busy} onClick={() => void submit()}>
        <Check size={16} /> Check-in
      </Button>
    </Sheet>
  );
}

function SystemLine({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex justify-center py-1">
      <p className="inline-flex items-center gap-1.5 rounded-full bg-surface-2 px-3 py-1 text-xs text-muted">{children}</p>
    </div>
  );
}

function Chat({ me }: { me: Profile }) {
  const { id } = useParams<{ id: string }>();
  const params = useSearchParams();
  const router = useRouter();
  const { connections, loaded } = useConns(me.id);
  const conn = connections.find((c) => c.id === id);
  const otherId = conn ? (conn.requesterId === me.id ? conn.addresseeId : conn.requesterId) : "";
  const other = useProfiles(otherId ? [otherId] : [])[otherId];
  const otherName = firstName(other?.fullName ?? "Teman");

  const [messages, setMessages] = useState<Message[] | null>(null);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [sheet, setSheet] = useState<{ initial?: StudySession } | null>(null);
  const [checkin, setCheckin] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const wantsCheckin = params.get("checkin") === "1";

  useEffect(() => {
    if (!conn || conn.status !== "accepted") return;
    const repo = getRepo();
    repo.listMsgs(conn.id).then(setMessages).catch(() => setError("Pesan gagal dimuat."));
    return repo.onMsg(conn.id, (m) => setMessages((xs) => (xs && !xs.some((x) => x.id === m.id) ? [...xs, m] : xs)));
  }, [conn?.id, conn?.status]);

  const seen = useRef(0);
  useEffect(() => {
    if (!messages?.length) return;
    endRef.current?.scrollIntoView({ behavior: seen.current ? "smooth" : "auto" });
    seen.current = messages.length;
  }, [messages?.length]);

  const msgs = useMemo(() => messages ?? [], [messages]);
  const stats = useMemo(() => pairStats(msgs, me.id, otherId), [msgs, me.id, otherId]);
  const session = useMemo(() => currentSession(msgs), [msgs]);

  useEffect(() => {
    if (wantsCheckin && messages && !stats.meToday) setCheckin(true);
  }, [wantsCheckin, messages, stats.meToday]);

  const suggested = useMemo(() => {
    if (!other?.quizAnswers || !me.quizAnswers) return [];
    return suggestPact(
      { name: me.fullName, answers: me.quizAnswers, mood: activeMood(me) },
      { name: other.fullName, answers: other.quizAnswers, mood: activeMood(other) },
      overlap(me.availability, other.availability),
      helpfulRules(msgs),
    );
  }, [me, other, msgs]);

  async function send(body: string, extra?: MessageExtra) {
    if (!conn) return;
    setError("");
    try {
      const m = await getRepo().sendMsg(conn.id, body, extra);
      setMessages((xs) => (xs && !xs.some((x) => x.id === m.id) ? [...xs, m] : xs));
    } catch (e) {
      setError(e instanceof RepoError ? e.message : "Pesan gagal dikirim.");
      throw e;
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (!body) return;
    setText("");
    send(body).catch(() => setText(body));
  }

  if (!loaded) return <Spinner />;
  if (!conn || conn.status !== "accepted")
    return (
      <PlainShell>
        <EmptyState title="Chat belum tersedia" body="Chat terbuka setelah ajakan belajar diterima." />
      </PlainShell>
    );

  const who = (m: Message) => (m.senderId === me.id ? "Kamu" : otherName);

  return (
    <PlainShell>
      <header className="sticky top-0 z-10 border-b border-line bg-canvas/90 backdrop-blur">
        <div className="flex items-center gap-3 px-4 py-3">
          <button onClick={() => router.push("/connections")} className="-ml-2 inline-flex h-10 w-10 items-center justify-center rounded-full text-muted hover:bg-surface" aria-label="Kembali">
            <ArrowLeft size={22} />
          </button>
          <Link href={`/profile/${otherId}`} className="flex min-w-0 flex-1 items-center gap-3">
            <Avatar name={other?.fullName ?? "?"} size={38} />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="truncate font-semibold">{other?.fullName ?? "…"}</p>
                {other?.isSample && <Tag>Contoh</Tag>}
              </div>
              <p className="truncate text-xs text-muted">{other?.university}</p>
            </div>
          </Link>
        </div>
        <div className="flex items-center gap-3 border-t border-line bg-surface/70 px-4 py-2">
          <Link href="/mondy" className="flex min-w-0 flex-1 items-center gap-2" aria-label="Lihat Mondy">
            <Mondy face={stats.face} size={32} />
            <StreakChip streak={stats.streak} />
            <span className="truncate text-xs font-semibold text-brand">Level {stats.level}</span>
          </Link>
          {stats.meToday ? (
            <span className={cx("inline-flex items-center gap-1 text-xs font-medium", stats.otherToday ? "text-ok" : "text-muted")}>
              <Check size={14} /> {stats.otherToday ? "Streak hari ini aman" : `Menunggu ${otherName}`}
            </span>
          ) : (
            <Button size="sm" onClick={() => setCheckin(true)}>
              <Check size={15} /> Check-in
            </Button>
          )}
        </div>
      </header>

      <div className="flex-1 space-y-2 px-4 pb-28 pt-4">
        {!messages && <Spinner />}
        {messages?.length === 0 && (
          <p className="py-10 text-center text-sm text-muted">Kalian sudah terhubung. Sapa dulu, lalu ajak sesi belajar pertama!</p>
        )}
        {msgs.map((m) => {
          if (m.kind === "agree") return <SystemLine key={m.id}><Handshake size={13} /> {who(m)} setuju dengan Study Pact</SystemLine>;
          if (m.kind === "checkin")
            return (
              <SystemLine key={m.id}>
                <CheckCircle2 size={13} className="text-ok" />
                {who(m)} check-in · nyaman {m.meta?.comfort ?? "-"}/5
                {m.meta?.followed !== undefined && (m.meta.followed ? " · pact dijalankan" : " · pact belum dijalankan")}
              </SystemLine>
            );
          const mine = m.senderId === me.id;
          return (
            <div key={m.id} className={cx("flex flex-col", mine ? "items-end" : "items-start")}>
              {m.kind === "session" && m.session ? (
                <SessionCard
                  msg={m}
                  msgs={msgs}
                  me={me.id}
                  other={otherName}
                  onAgree={() => send("Setuju dengan Study Pact", { kind: "agree", meta: { ref: m.id } })}
                  onCounter={() => setSheet({ initial: { ...m.session!, pact: m.session!.pact ?? [] } })}
                />
              ) : (
                <p
                  className={cx(
                    "max-w-[80%] whitespace-pre-wrap break-words rounded-3xl px-4 py-2.5 text-[15px]",
                    mine ? "rounded-br-lg bg-brand text-white" : "rounded-bl-lg border border-line bg-surface text-ink",
                  )}
                >
                  {m.body}
                </p>
              )}
              <span className="mt-0.5 px-1 text-[11px] text-faint">{fmtTime(m.createdAt)}</span>
            </div>
          );
        })}
        <div ref={endRef} />
      </div>

      <div className="pb-safe fixed inset-x-0 bottom-0 border-t border-line bg-surface/95 px-3 pt-3 backdrop-blur">
        <div className="mx-auto max-w-md">
          {error && (
            <div className="mb-2">
              <ErrorNote>{error}</ErrorNote>
            </div>
          )}
          <form onSubmit={submit} className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSheet({})}
              aria-label="Ajak sesi belajar"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent-ink hover:bg-accent hover:text-white"
            >
              <CalendarPlus size={20} />
            </button>
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Tulis pesan…"
              maxLength={2000}
              className="h-11 min-w-0 flex-1 rounded-full border border-line bg-canvas px-4 text-[15px] outline-none focus:border-brand"
            />
            <button type="submit" disabled={!text.trim()} aria-label="Kirim" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand text-white disabled:bg-brand/40">
              <Send size={18} />
            </button>
          </form>
        </div>
      </div>

      {sheet && (
        <SessionSheet
          initial={sheet.initial}
          suggested={suggested}
          author={firstName(me.fullName)}
          onClose={() => setSheet(null)}
          onSend={(s) => send(`Ajakan sesi belajar: ${s.topic}`, { kind: "session", session: s })}
        />
      )}
      {checkin && (
        <CheckinSheet
          session={session}
          onClose={() => {
            setCheckin(false);
            if (wantsCheckin) router.replace(`/chat/${id}`, { scroll: false });
          }}
          onSend={(comfort, followed, helpful) =>
            send("Check-in", { kind: "checkin", meta: { day: todayKey(), ref: session?.id, comfort, followed, helpful } })
          }
        />
      )}
    </PlainShell>
  );
}

export default function ChatPage() {
  return (
    <Suspense fallback={<Spinner />}>
      <RequireProfile>{(me) => <Chat me={me} />}</RequireProfile>
    </Suspense>
  );
}
