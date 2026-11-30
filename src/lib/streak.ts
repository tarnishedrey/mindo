import { todayKey } from "./mood";
import type { Message } from "./types";

export type Face = "neutral" | "wink" | "happy" | "love";

export const xpRules = { checkin: 2, together: 10, pact: 5, perLevel: 50 };

export type PairStats = {
  streak: number;
  days: number;
  xp: number;
  level: number;
  progress: number;
  face: Face;
  meToday: boolean;
  otherToday: boolean;
};

export function shiftDay(day: string, by: number): string {
  const [y, m, d] = day.split("-").map(Number);
  return todayKey(new Date(y, m - 1, d + by, 12));
}

export const faceOf = (streak: number): Face =>
  streak >= 3 ? "love" : streak === 2 ? "happy" : streak === 1 ? "wink" : "neutral";

const checkins = (msgs: Message[]) => msgs.filter((m) => m.kind === "checkin" && m.meta?.day);

export function streakOf(days: Iterable<string>, today = todayKey()): number {
  const set = new Set(days);
  let day = set.has(today) ? today : shiftDay(today, -1);
  let n = 0;
  while (set.has(day)) {
    n += 1;
    day = shiftDay(day, -1);
  }
  return n;
}

export function pairStats(msgs: Message[], meId: string, otherId: string, today = todayKey()): PairStats {
  const byDay = new Map<string, Map<string, Message>>();
  for (const m of checkins(msgs)) {
    const day = m.meta!.day!;
    if (!byDay.has(day)) byDay.set(day, new Map());
    byDay.get(day)!.set(m.senderId, m);
  }

  let xp = 0;
  const together: string[] = [];
  byDay.forEach((who, day) => {
    xp += who.size * xpRules.checkin;
    const mine = who.get(meId);
    const theirs = who.get(otherId);
    if (!mine || !theirs) return;
    together.push(day);
    xp += xpRules.together;
    if (mine.meta?.followed && theirs.meta?.followed) xp += xpRules.pact;
  });

  const streak = streakOf(together, today);
  return {
    streak,
    days: together.length,
    xp,
    level: 1 + Math.floor(xp / xpRules.perLevel),
    progress: (xp % xpRules.perLevel) / xpRules.perLevel,
    face: faceOf(streak),
    meToday: byDay.get(today)?.has(meId) ?? false,
    otherToday: byDay.get(today)?.has(otherId) ?? false,
  };
}

export function agreedBy(session: Message, msgs: Message[]): Set<string> {
  const who = new Set([session.senderId]);
  msgs.forEach((m) => m.kind === "agree" && m.meta?.ref === session.id && who.add(m.senderId));
  return who;
}

export function currentSession(msgs: Message[], today = todayKey()): Message | null {
  const sessions = msgs.filter((m) => m.kind === "session" && m.session && agreedBy(m, msgs).size >= 2);
  const due = sessions.filter((m) => m.session!.date <= today);
  return due.sort((x, y) => `${y.session!.date}${y.session!.time}`.localeCompare(`${x.session!.date}${x.session!.time}`))[0] ?? null;
}

export function nextSession(msgs: Message[], today = todayKey()): Message | null {
  return (
    msgs
      .filter((m) => m.kind === "session" && m.session && m.session.date >= today)
      .sort((x, y) => `${x.session!.date}${x.session!.time}`.localeCompare(`${y.session!.date}${y.session!.time}`))[0] ?? null
  );
}

export function helpfulRules(msgs: Message[]): string[] {
  return [...new Set(checkins(msgs).flatMap((m) => m.meta?.helpful ?? []))];
}
