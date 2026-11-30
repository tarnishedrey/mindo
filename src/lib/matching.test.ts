import { describe, expect, it } from "vitest";
import { habitScore, rank, scoreMatch, overlap } from "./matching";
import { moodFit } from "./mood";
import { personalityOf, toVector } from "./quiz";
import type { Profile } from "./types";

const quietNight = [5, 5, 5, 1, 1, 1, 1, 1, 5, 5];
const opposite = [1, 1, 1, 5, 5, 5, 5, 5, 1, 1];
const today = "2026-12-01";

const base: Profile = {
  id: "me", fullName: "Aku", university: "Universitas Brawijaya", city: "Malang", faculty: "", studyProgram: "",
  year: 1, bio: "", courses: ["Kalkulus", "Statistika Dasar"], availability: ["mon-malam", "wed-malam", "sat-pagi"],
  quizAnswers: quietNight, mood: null, moodDate: null, createdAt: "",
};
const p = (id: string, over: Partial<Profile>): Profile => ({ ...base, id, fullName: id, ...over });

describe("quiz", () => {
  it("maps the 10 answers to five poles", () => {
    expect(toVector(quietNight)).toEqual({ suasana: -1, caraKerja: -1, ritme: -1, waktu: 1, mode: 1 });
    expect(toVector(Array(10).fill(3))).toEqual({ suasana: 0, caraKerja: 0, ritme: 0, waktu: 0, mode: 0 });
  });
  it("still reads old 8-answer quizzes, with ritme left neutral", () => {
    expect(toVector([5, 1, 5, 1, 1, 5, 1, 5])).toEqual({ suasana: -1, caraKerja: -1, ritme: 0, waktu: 1, mode: 1 });
  });
  it("rejects bad input", () => {
    expect(() => toVector([1, 2, 3])).toThrow();
    expect(() => toVector([0, 3, 3, 3, 3, 3, 3, 3, 3, 3])).toThrow();
  });
  it("names personalities, including Adaptif for the flexible middle", () => {
    expect(personalityOf(toVector(quietNight)).name).toBe("Fokus Mandiri");
    expect(personalityOf(toVector(opposite)).name).toBe("Kolaborator Aktif");
    expect(personalityOf(toVector(Array(10).fill(3))).name).toBe("Adaptif");
  });
});

describe("matching", () => {
  it("habit similarity is 1 for identical and 0 for opposite answers", () => {
    expect(habitScore(quietNight, quietNight)).toBe(1);
    expect(habitScore(quietNight, opposite)).toBe(0);
  });
  it("compares an old and a new quiz on the four dimensions they share", () => {
    expect(habitScore([5, 1, 5, 1, 1, 5, 1, 5], quietNight)).toBe(1);
  });
  it("shared items ignore case and duplicates", () => {
    expect(overlap(["Kalkulus", "kalkulus ", "Fisika"], ["KALKULUS"])).toEqual(["Kalkulus"]);
  });
  it("a perfect twin scores 100", () => {
    const r = scoreMatch(base, p("twin", {}), today)!;
    expect(r.score).toBe(100);
    expect(r.parts.mood).toBeNull();
    expect(r.reasons.length).toBeGreaterThan(2);
  });
  it("ranks the better match first and skips people without a quiz", () => {
    const close = p("close", { quizAnswers: [4, 4, 4, 2, 2, 2, 2, 2, 4, 4] });
    const far = p("far", { quizAnswers: opposite, availability: [], courses: [] });
    const noQuiz = p("noquiz", { quizAnswers: null });
    const ranked = rank(base, [far, noQuiz, close, base], "semua", today);
    expect(ranked.map((r) => r.profile.id)).toEqual(["close", "far"]);
    expect(ranked[1].score).toBe(0);
  });
  it("filters by campus and city", () => {
    const otherCampus = p("um", { university: "Universitas Negeri Malang" });
    const otherCity = p("ui", { university: "Universitas Indonesia", city: "Depok" });
    expect(rank(base, [otherCampus, otherCity], "kampus", today)).toHaveLength(0);
    expect(rank(base, [otherCampus, otherCity], "kota", today).map((r) => r.profile.id)).toEqual(["um"]);
    expect(rank(base, [otherCampus, otherCity], "semua", today)).toHaveLength(2);
  });
});

describe("study mood layer", () => {
  const me = { ...base, mood: "fokus" as const, moodDate: today };
  it("is symmetric and rewards the same mood", () => {
    expect(moodFit("fokus", "diskusi")).toBe(moodFit("diskusi", "fokus"));
    expect(moodFit("fokus", "fokus")).toBe(1);
    expect(moodFit("diskusi", "bantu")).toBeGreaterThan(moodFit("fokus", "diskusi"));
  });
  it("only counts when both moods were picked today", () => {
    const stale = p("stale", { mood: "fokus", moodDate: "2026-11-30" });
    expect(scoreMatch(me, stale, today)!.parts.mood).toBeNull();
  });
  it("re-ranks two equal habit matches by today's mood", () => {
    const calm = p("calm", { mood: "fokus", moodDate: today });
    const chatty = p("chatty", { mood: "diskusi", moodDate: today });
    const ranked = rank(me, [chatty, calm], "semua", today);
    expect(ranked.map((r) => r.profile.id)).toEqual(["calm", "chatty"]);
    expect(ranked[0].reasons[0]).toMatch(/Mood hari ini sama/);
  });
});
