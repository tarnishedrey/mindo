"use client";

import { CalendarDays, CalendarPlus, Check, CheckCircle2, Clock, Handshake, MapPin, Send, Video } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Fragment, Suspense, useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { BackButton, PlainShell } from "@/components/AppShell";
import { RequireProfile } from "@/components/AuthProvider";
import { Mondy } from "@/components/Mondy";
import { Celebrate } from "@/components/Motion";
import { PactEditor, PactRules } from "@/components/Pact";
import { SafetyMenu } from "@/components/Safety";
import { StreakChip } from "@/components/PairCard";
import { Avatar, Button, EmptyState, ErrorNote, Field, Input, Sheet, Spinner, Tag, cx } from "@/components/ui";
import { getRepo, RepoError } from "@/lib/data";
import { activityKinds, type MessageExtra } from "@/lib/data/repo";
import { peek, update, useQuery } from "@/lib/store";
import { dayOf, endTime, firstName, fmtDay, fmtTime } from "@/lib/format";
import { useConns, useProfiles } from "@/lib/hooks";
import { overlap } from "@/lib/matching";
import { activeMood, todayKey } from "@/lib/mood";
import { suggestPact } from "@/lib/pact";
import { agreedBy, currentSession, helpfulRules, pairStats } from "@/lib/streak";
import type { Message, PactRule, Profile, StudySession } from "@/lib/types";

const comfortScale = ["Tidak nyaman", "Kurang", "Biasa", "Nyaman", "Sangat nyaman"];
const durations = [25, 50, 90];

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
    <div className="w-[19rem] max-w-full rounded-[22px] border border-line bg-surface p-4 shadow-[0_1px_2px_rgba(63,38,20,0.06)]">
      <p className="text-[11px] font-bold uppercase tracking-wider text-accent-ink">Ajakan sesi belajar</p>
      <p className="mt-1 text-[17px] font-bold leading-snug text-brand">{s.topic}</p>
      <div className="mt-2 space-y-1 text-[13px] text-ink">
        <p className="flex items-center gap-2">
          <CalendarDays size={15} className="shrink-0 text-brand" />
          {fmtDay(s.date)}, {s.time}
          {s.duration ? `–${endTime(s.time, s.duration)}` : ""}
        </p>
        <p className="flex items-center gap-2">
          {s.mode === "online" ? <Video size={15} className="shrink-0 text-brand" /> : <MapPin size={15} className="shrink-0 text-brand" />}
          <span className="truncate">
            {s.mode === "online" ? "Online" : "Tatap muka"}
            {s.place && ` · ${s.place}`}
          </span>
        </p>
      </div>

      {pact.length > 0 && (
        <div className="mt-3 rounded-[16px] bg-surface-2 p-3">
          <p className="mb-2 flex items-center gap-1.5 text-xs font-bold text-brand">
            <Handshake size={14} /> Study Pact
          </p>
          <PactRules rules={pact} compact />
        </div>
      )}

      <div className="mt-3">
        {both ? (
          <p className="flex items-center gap-1.5 text-xs font-semibold text-ok">
            <CheckCircle2 size={15} /> Disepakati kalian berdua
          </p>
        ) : agreed.has(me) ? (
          <p className="flex items-center gap-1.5 text-xs text-muted">
            <Clock size={14} /> Menunggu {other} setuju
          </p>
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

function IconInput({ icon, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { icon: React.ReactNode }) {
  return (
    <div className="relative">
      <Input {...props} className="pr-11" />
      <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-brand">{icon}</span>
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
    initial ?? { topic: "", date: todayKey(tomorrow), time: "19:00", duration: 50, mode: "offline", place: "", pact: suggested },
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
    <Sheet title={initial ? "Ajukan versi lain" : "Ajak sesi belajar"} subtitle="Atur waktu, lalu belajar bareng." onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Materi">
          <Input required value={s.topic} onChange={(e) => set("topic", e.target.value)} placeholder="Contoh: Latihan soal limit Kalkulus" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Tanggal">
            <Input type="date" required min={todayKey()} value={s.date} onChange={(e) => set("date", e.target.value)} className="px-3" />
          </Field>
          <Field label="Jam">
            <Input type="time" required value={s.time} onChange={(e) => set("time", e.target.value)} className="px-3" />
          </Field>
        </div>
        <div>
          <p className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-brand">
            <Clock size={15} /> Durasi belajar
          </p>
          <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Durasi belajar">
            {durations.map((d) => (
              <button
                key={d}
                type="button"
                role="radio"
                aria-checked={s.duration === d}
                onClick={() => set("duration", d)}
                className={cx(
                  "h-11 rounded-[14px] border text-sm font-semibold transition-colors",
                  s.duration === d ? "border-brand bg-brand text-white" : "border-line bg-surface text-brand hover:border-brand",
                )}
              >
                {d} menit
              </button>
            ))}
          </div>
          {s.duration && <p className="mt-1.5 text-xs text-muted">Sesi selesai pukul {endTime(s.time, s.duration)}</p>}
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
                "flex h-12 items-center justify-center gap-2 rounded-[14px] border text-sm font-semibold transition-colors",
                s.mode === m ? "border-brand bg-accent-soft text-brand" : "border-line bg-surface text-muted hover:border-brand",
              )}
            >
              {m === "online" ? <Video size={17} /> : <MapPin size={17} />}
              {m === "online" ? "Online" : "Tatap muka"}
            </button>
          ))}
        </div>
        <Field label={s.mode === "online" ? "Link meeting (opsional)" : "Tempat"}>
          <IconInput
            icon={s.mode === "online" ? <Video size={18} /> : <MapPin size={18} />}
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
    <Sheet title="Check-in belajar hari ini" subtitle="Jawabanmu membantu Mindo menyusun pact berikutnya." onClose={onClose}>
      <p className="text-sm font-semibold text-brand">Seberapa nyaman belajar bareng tadi?</p>
      <div className="mt-2 grid grid-cols-5 gap-1.5" role="radiogroup" aria-label="Kenyamanan">
        {comfortScale.map((label, i) => (
          <button
            key={label}
            type="button"
            role="radio"
            aria-checked={comfort === i + 1}
            onClick={() => setComfort(i + 1)}
            className={cx(
              "flex flex-col items-center gap-1 rounded-[14px] border px-1 py-2.5 text-[11px] leading-tight transition-colors",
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
          <p className="mt-5 text-sm font-semibold text-brand">Study Pact &ldquo;{session!.session!.topic}&rdquo; dijalankan?</p>
          <div className="mt-2 grid grid-cols-3 gap-2" role="radiogroup" aria-label="Pact dijalankan">
            {(["ya", "sebagian", "tidak"] as const).map((v) => (
              <button
                key={v}
                type="button"
                role="radio"
                aria-checked={followed === v}
                onClick={() => setFollowed(v)}
                className={cx(
                  "h-11 rounded-[14px] border text-sm font-semibold capitalize transition-colors",
                  followed === v ? "border-brand bg-accent-soft text-brand" : "border-line text-muted hover:border-brand",
                )}
              >
                {v}
              </button>
            ))}
          </div>
          <p className="mt-5 text-sm font-semibold text-brand">Aturan yang paling membantu</p>
          <p className="text-xs text-muted">Boleh pilih lebih dari satu.</p>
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
                    "rounded-full border px-3 py-1.5 text-left text-xs font-semibold transition-colors",
                    on ? "border-brand bg-brand text-white" : "border-line text-brand hover:border-brand",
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
        <Check size={18} /> Check-in
      </Button>
    </Sheet>
  );
}

function SystemLine({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex justify-center py-1">
      <p className="inline-flex items-center gap-1.5 rounded-full bg-surface/80 px-3 py-1 text-xs text-muted">{children}</p>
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

  const msgKey = conn?.status === "accepted" ? `msgs:${conn.id}` : null;
  const q = useQuery<Message[]>(msgKey, () => getRepo().listMsgs(conn!.id), 0);
  const messages = q.data ?? null;
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [sheet, setSheet] = useState<{ initial?: StudySession } | null>(null);
  const [checkin, setCheckin] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const wantsCheckin = params.get("checkin") === "1";

  const add = useCallback(
    (m: Message) => {
      if (!msgKey) return;
      update<Message[]>(msgKey, (xs) => (!xs ? [m] : xs.some((x) => x.id === m.id) ? xs : [...xs, m]));
    },
    [msgKey],
  );

  useEffect(() => {
    if (!msgKey) return;
    return getRepo().onMsg(msgKey.slice(5), add);
  }, [msgKey, add]);

  useEffect(() => {
    if (q.error) setError("Pesan gagal dimuat.");
  }, [q.error]);

  useEffect(() => {
    if (!messages || !msgKey || peek("activity") === undefined) return;
    const cid = msgKey.slice(5);
    update<Message[]>("activity", (xs = []) => [
      ...xs.filter((m) => m.connectionId !== cid),
      ...messages.filter((m) => activityKinds.includes(m.kind)),
    ]);
  }, [messages, msgKey]);

  const seen = useRef(0);
  useEffect(() => {
    if (!messages?.length) return;
    endRef.current?.scrollIntoView({ behavior: seen.current ? "smooth" : "auto" });
    seen.current = messages.length;
  }, [messages?.length]);

  const msgs = useMemo(() => messages ?? [], [messages]);
  const stats = useMemo(() => pairStats(msgs, me.id, otherId), [msgs, me.id, otherId]);

  const initial = useRef<Set<string> | null>(null);
  useEffect(() => {
    if (messages && !initial.current) initial.current = new Set(messages.map((m) => m.id));
  }, [messages]);
  const fresh = (id: string) => !!initial.current && !initial.current.has(id);

  const [party, setParty] = useState<{ title: string; body: string } | null>(null);
  const endParty = useCallback(() => setParty(null), []);
  const prev = useRef<{ streak: number; level: number } | null>(null);
  useEffect(() => {
    if (!messages || !otherId) return;
    const p = prev.current;
    prev.current = { streak: stats.streak, level: stats.level };
    if (!p) return;
    if (stats.level > p.level) setParty({ title: `Mondy naik ke level ${stats.level}!`, body: `Terus belajar bareng ${otherName} supaya Mondy makin besar.` });
    else if (stats.streak > p.streak) setParty({ title: `Streak ${stats.streak} hari! 🔥`, body: `Kamu dan ${otherName} sama-sama check-in hari ini.` });
  }, [messages, otherId, otherName, stats.streak, stats.level]);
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
      add(await getRepo().sendMsg(conn.id, body, extra));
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
        <EmptyState
          title={conn?.status === "blocked" ? "Chat ini tidak tersedia lagi" : "Chat belum tersedia"}
          body={conn?.status === "blocked" ? "Kalian tidak lagi terhubung di Mindo." : "Chat terbuka setelah ajakan belajar diterima."}
        />
      </PlainShell>
    );

  const who = (m: Message) => (m.senderId === me.id ? "Kamu" : otherName);

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col bg-surface-2">
      <header className="sticky top-0 z-10 border-b border-line bg-canvas/95 backdrop-blur">
        <div className="flex items-center gap-3 px-4 py-3">
          <BackButton href="/connections" />
          <Link href={`/profile/${otherId}`} className="flex min-w-0 flex-1 items-center gap-3">
            <Avatar name={other?.fullName ?? "?"} size={42} />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="truncate font-bold text-brand">{other?.fullName ?? "…"}</p>
                {other?.isSample && <Tag>Contoh</Tag>}
              </div>
              <p className="truncate text-xs text-muted">{other?.university}</p>
            </div>
          </Link>
          {other && <SafetyMenu userId={other.id} name={other.fullName} onBlocked={() => router.replace("/connections")} />}
        </div>
        <div className="flex items-center gap-3 border-t border-line px-4 py-2">
          <Link href="/mondy" className="flex min-w-0 flex-1 items-center gap-2" aria-label="Lihat Mondy">
            <Mondy key={stats.face} face={stats.face} size={30} className="animate-pop" />
            <StreakChip streak={stats.streak} />
            <span className="truncate text-xs font-bold text-brand">Level {stats.level}</span>
          </Link>
          {stats.meToday ? (
            <span className={cx("inline-flex items-center gap-1 text-xs font-semibold", stats.otherToday ? "text-ok" : "text-muted")}>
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
        {msgs.map((m, i) => {
          const day = dayOf(m.createdAt);
          const divider = i === 0 || dayOf(msgs[i - 1].createdAt) !== day;
          const mine = m.senderId === me.id;
          let body;
          if (m.kind === "agree")
            body = (
              <SystemLine>
                <Handshake size={13} /> {who(m)} setuju dengan Study Pact
              </SystemLine>
            );
          else if (m.kind === "checkin")
            body = (
              <SystemLine>
                <CheckCircle2 size={13} className="text-ok" />
                {who(m)} check-in · nyaman {m.meta?.comfort ?? "-"}/5
                {m.meta?.followed !== undefined && (m.meta.followed ? " · pact dijalankan" : " · pact belum dijalankan")}
              </SystemLine>
            );
          else if (m.kind === "session" && m.session)
            body = (
              <div className={cx("flex flex-col", mine ? "items-end" : "items-start")}>
                <SessionCard
                  msg={m}
                  msgs={msgs}
                  me={me.id}
                  other={otherName}
                  onAgree={() => send("Setuju dengan Study Pact", { kind: "agree", meta: { ref: m.id } })}
                  onCounter={() => setSheet({ initial: { ...m.session!, pact: m.session!.pact ?? [] } })}
                />
                <span className="mt-1 px-1 text-[11px] text-muted">{fmtTime(m.createdAt)}</span>
              </div>
            );
          else
            body = (
              <div className={cx("flex", mine ? "justify-end" : "justify-start")}>
                <div
                  className={cx(
                    "max-w-[80%] rounded-[20px] px-4 py-2.5",
                    mine ? "rounded-br-md bg-brand text-white" : "rounded-bl-md bg-surface text-ink shadow-[0_1px_2px_rgba(63,38,20,0.06)]",
                  )}
                >
                  <p className="whitespace-pre-wrap break-words text-[15px] leading-snug">{m.body}</p>
                  <p className={cx("mt-0.5 text-right text-[10px]", mine ? "text-white/70" : "text-muted")}>{fmtTime(m.createdAt)}</p>
                </div>
              </div>
            );
          if (fresh(m.id)) body = <div className={cx("bubble-in", mine ? "origin-bottom-right" : "origin-bottom-left")}>{body}</div>;
          return (
            <Fragment key={m.id}>
              {divider && (
                <div className="flex justify-center py-2">
                  <span className="rounded-full bg-brand-soft px-3.5 py-1 text-xs font-semibold text-brand">{fmtDay(day)}</span>
                </div>
              )}
              {body}
            </Fragment>
          );
        })}
        <div ref={endRef} />
      </div>

      <div className="pb-safe fixed inset-x-0 bottom-0 border-t border-line bg-canvas/95 px-3 pt-3 backdrop-blur">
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
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent-soft text-brand hover:bg-brand-soft"
            >
              <CalendarPlus size={20} />
            </button>
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Tulis pesan…"
              aria-label="Tulis pesan"
              maxLength={2000}
              className="h-11 min-w-0 flex-1 rounded-full border border-line bg-surface px-4 text-[15px] outline-none focus:border-brand"
            />
            <button type="submit" disabled={!text.trim()} aria-label="Kirim" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand text-white disabled:bg-brand/30">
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
      {party && <Celebrate face={stats.face} title={party.title} body={party.body} onDone={endParty} />}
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
    </div>
  );
}

export default function ChatPage() {
  return (
    <Suspense fallback={<Spinner />}>
      <RequireProfile>{(me) => <Chat me={me} />}</RequireProfile>
    </Suspense>
  );
}
