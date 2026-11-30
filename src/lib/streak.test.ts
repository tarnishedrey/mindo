import { describe, expect, it } from "vitest";
import { agreedBy, currentSession, faceOf, pairStats, shiftDay, streakOf } from "./streak";
import type { Message } from "./types";

const today = "2026-12-01";
let n = 0;
const msg = (over: Partial<Message>): Message => ({
  id: `m${++n}`, connectionId: "c", senderId: "a", body: "", kind: "text", session: null, meta: null, createdAt: "", ...over,
});
const checkin = (who: string, day: string, followed = false) =>
  msg({ senderId: who, kind: "checkin", meta: { day, comfort: 4, followed } });

describe("streak", () => {
  it("shifts days across month ends", () => {
    expect(shiftDay("2026-12-01", -1)).toBe("2026-11-30");
    expect(shiftDay("2026-12-31", 1)).toBe("2027-01-01");
  });
  it("counts consecutive days ending today or yesterday", () => {
    expect(streakOf(["2026-11-29", "2026-11-30", today], today)).toBe(3);
    expect(streakOf(["2026-11-29", "2026-11-30"], today)).toBe(2);
    expect(streakOf(["2026-11-28", "2026-11-29"], today)).toBe(0);
  });
  it("only counts a day when both partners checked in", () => {
    const msgs = [checkin("a", "2026-11-30"), checkin("b", "2026-11-30"), checkin("a", today)];
    const s = pairStats(msgs, "a", "b", today);
    expect(s.streak).toBe(1);
    expect(s.days).toBe(1);
    expect(s.meToday).toBe(true);
    expect(s.otherToday).toBe(false);
  });
  it("gives XP for check-ins, studying together and following the pact", () => {
    const msgs = [checkin("a", today, true), checkin("b", today, true)];
    expect(pairStats(msgs, "a", "b", today).xp).toBe(2 + 2 + 10 + 5);
  });
  it("levels up every 50 XP", () => {
    const days = ["2026-11-27", "2026-11-28", "2026-11-29", "2026-11-30", today];
    const s = pairStats(days.flatMap((d) => [checkin("a", d, true), checkin("b", d, true)]), "a", "b", today);
    expect(s.xp).toBe(95);
    expect(s.level).toBe(2);
    expect(s.progress).toBeCloseTo(0.9);
    expect(s.face).toBe("love");
  });
  it("maps the streak to Mondy's face", () => {
    expect([0, 1, 2, 3, 9].map(faceOf)).toEqual(["neutral", "wink", "happy", "love", "love"]);
  });
});

describe("sessions", () => {
  const s1 = msg({ senderId: "a", kind: "session", session: { date: "2026-11-30", time: "19:00", mode: "online", place: "", topic: "Limit" } });
  const s2 = msg({ senderId: "a", kind: "session", session: { date: "2026-12-05", time: "19:00", mode: "online", place: "", topic: "Turunan" } });
  const ok = msg({ senderId: "b", kind: "agree", meta: { ref: s1.id } });
  it("tracks who agreed to the pact", () => {
    expect([...agreedBy(s1, [s1, ok])]).toEqual(["a", "b"]);
    expect([...agreedBy(s2, [s2, ok])]).toEqual(["a"]);
  });
  it("finds the latest agreed session that has started", () => {
    expect(currentSession([s1, s2, ok], today)?.id).toBe(s1.id);
    expect(currentSession([s1, s2], today)).toBeNull();
  });
});
