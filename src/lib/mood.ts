import type { Mood, Profile } from "./types";

export const moods: { key: Mood; label: string; hint: string }[] = [
  { key: "fokus", label: "Fokus tenang", hint: "Belajar dalam hening" },
  { key: "diskusi", label: "Diskusi aktif", hint: "Bahas sambil ngobrol" },
  { key: "produktif", label: "Kejar target", hint: "Selesaikan tugas" },
  { key: "santai", label: "Santai", hint: "Pelan-pelan saja" },
  { key: "bantu", label: "Butuh penjelasan", hint: "Ada materi yang belum paham" },
];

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
