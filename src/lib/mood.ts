import type { Mood, Profile } from "./types";

export const moods: { key: Mood; label: string; short: string; hint: string; tint: string }[] = [
  { key: "fokus", label: "Focus Mode", short: "Focus", hint: "Belajar tenang tanpa gangguan", tint: "#fdecd6" },
  { key: "diskusi", label: "Discussion Mode", short: "Discussion", hint: "Bahas materi sambil ngobrol", tint: "#fbe3d3" },
  { key: "produktif", label: "Productivity Mode", short: "Productive", hint: "Tugas numpuk, ayo kebut bareng", tint: "#fcdfd1" },
  { key: "santai", label: "Casual Learning", short: "Casual", hint: "Belajar santai, boleh sambil ngopi", tint: "#f6e7da" },
  { key: "bantu", label: "Help Me Understand", short: "Help me", hint: "Ada materi yang belum dipahami", tint: "#f5dcd8" },
];

export const moodOf = (m: Mood) => moods.find((x) => x.key === m)!;

export const moodLabel = (m: Mood) => moods.find((x) => x.key === m)?.label ?? m;

export function todayKey(d = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export const activeMood = (p: Pick<Profile, "mood" | "moodDate" | "isSample">, today = todayKey()): Mood | null =>
  p.mood && (p.moodDate === today || p.isSample) ? p.mood : null;

const fitTable: Partial<Record<`${Mood}-${Mood}`, number>> = {
  "fokus-produktif": 0.8,
  "diskusi-bantu": 0.9,
  "diskusi-santai": 0.7,
  "produktif-bantu": 0.5,
  "santai-bantu": 0.6,
  "fokus-santai": 0.5,
  "produktif-santai": 0.4,
  "diskusi-produktif": 0.4,
  "fokus-bantu": 0.3,
  "fokus-diskusi": 0.2,
};

export function moodFit(a: Mood, b: Mood): number {
  if (a === b) return a === "bantu" ? 0.6 : 1;
  return fitTable[`${a}-${b}`] ?? fitTable[`${b}-${a}`] ?? 0.5;
}
