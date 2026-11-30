"use client";

import { Check, Clock, Flame } from "lucide-react";
import Link from "next/link";
import { firstName } from "@/lib/format";
import type { Pair } from "@/lib/hooks";
import { xpRules } from "@/lib/streak";
import { Mondy, faceLabel } from "./Mondy";
import { ButtonLink, Progress, cx } from "./ui";

export function StreakChip({ streak, className }: { streak: number; className?: string }) {
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold",
        streak > 0 ? "bg-accent-soft text-accent-ink" : "bg-surface-2 text-muted",
        className,
      )}
    >
      <Flame size={13} className={streak > 0 ? "text-accent" : undefined} />
      {streak} hari
    </span>
  );
}

export function CheckinStatus({ pair }: { pair: Pair }) {
  const name = firstName(pair.other?.fullName ?? "Teman");
  const { meToday, otherToday } = pair.stats;
  if (!meToday)
    return (
      <ButtonLink href={`/chat/${pair.conn.id}?checkin=1`} block>
        <Check size={16} /> Check-in belajar hari ini
      </ButtonLink>
    );
  return (
    <p className={cx("flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-medium", otherToday ? "bg-ok-soft text-ok" : "bg-surface-2 text-muted")}>
      {otherToday ? <Check size={16} /> : <Clock size={16} />}
      {otherToday ? "Kalian berdua sudah check-in hari ini" : `Kamu sudah check-in. Menunggu ${name}.`}
    </p>
  );
}

export function PairCard({ pair, big }: { pair: Pair; big?: boolean }) {
  const { stats } = pair;
  const name = firstName(pair.other?.fullName ?? "Teman");
  return (
    <div className="rounded-[var(--radius-card)] border border-line bg-surface p-4 shadow-[0_1px_2px_rgba(63,38,20,0.05)]">
      <Link href={`/chat/${pair.conn.id}`} className="flex items-center gap-4">
        <div className={cx("flex shrink-0 items-center justify-center rounded-3xl bg-surface-2", big ? "h-28 w-28" : "h-20 w-20")}>
          <Mondy face={stats.face} size={big ? 96 : 68} className={big ? "animate-bob" : undefined} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium text-muted">Mondy bersama</p>
          <p className="truncate text-lg font-bold leading-tight text-ink">{pair.other?.fullName ?? "…"}</p>
          <div className="mt-2 flex items-center gap-2">
            <StreakChip streak={stats.streak} />
            <span className="text-xs font-semibold text-brand">Level {stats.level}</span>
          </div>
          <div className="mt-2.5">
            <Progress value={stats.progress} label={`XP menuju level ${stats.level + 1}`} />
            <p className="mt-1 text-[11px] text-muted">
              {stats.xp % xpRules.perLevel}/{xpRules.perLevel} XP menuju level {stats.level + 1}
            </p>
          </div>
        </div>
      </Link>
      {big && <p className="mt-3 text-[13px] text-muted">{faceLabel[stats.face]}. Streak bertambah setiap hari kamu dan {name} sama-sama check-in.</p>}
      <div className="mt-3">
        <CheckinStatus pair={pair} />
      </div>
    </div>
  );
}
