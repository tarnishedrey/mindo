export type DimensionKey = "suasana" | "caraKerja" | "ritme" | "waktu" | "mode";

export const dims: Record<DimensionKey, { title: string; low: string; high: string }> = {
  suasana: { title: "Suasana belajar", low: "Tenang", high: "Diskusi" },
  caraKerja: { title: "Cara kerja", low: "Mandiri dulu", high: "Bareng dari awal" },
  ritme: { title: "Ritme sesi", low: "Terencana", high: "Mengalir" },
  waktu: { title: "Waktu terbaik", low: "Pagi–siang", high: "Malam" },
  mode: { title: "Mode belajar", low: "Online", high: "Tatap muka" },
};

export const dimKeys = Object.keys(dims) as DimensionKey[];

export type Question = { id: number; text: string; dimension: DimensionKey; direction: 1 | -1 };

export const questions: Question[] = [
  { id: 1, text: "Saat belajar bareng, aku lebih suka masing-masing fokus dalam diam dan baru bertanya kalau perlu.", dimension: "suasana", direction: -1 },
  { id: 2, text: "Aku lebih suka mencoba soal sendiri dulu sebelum membandingkan jawaban.", dimension: "caraKerja", direction: -1 },
  { id: 3, text: "Sebelum belajar bareng, aku ingin sudah jelas materi apa yang akan dibahas.", dimension: "ritme", direction: -1 },
  { id: 4, text: "Konsentrasiku paling bagus di pagi atau siang hari.", dimension: "waktu", direction: -1 },
  { id: 5, text: "Belajar bareng lewat video call sudah cukup efektif buatku.", dimension: "mode", direction: -1 },
  { id: 6, text: "Aku lebih cepat paham kalau materinya dibahas sambil ngobrol dan saling bertanya.", dimension: "suasana", direction: 1 },
  { id: 7, text: "Aku lebih suka mengerjakan soal bersama-sama dari langkah pertama.", dimension: "caraKerja", direction: 1 },
  { id: 8, text: "Aku nyaman belajar bareng tanpa rencana, mengalir saja sesuai kebutuhan.", dimension: "ritme", direction: 1 },
  { id: 9, text: "Aku paling produktif belajar setelah magrib atau malam hari.", dimension: "waktu", direction: 1 },
  { id: 10, text: "Aku lebih fokus kalau belajar bareng secara langsung.", dimension: "mode", direction: 1 },
];

const legacy: Pick<Question, "dimension" | "direction">[] = [
  { dimension: "suasana", direction: -1 },
  { dimension: "suasana", direction: 1 },
  { dimension: "caraKerja", direction: -1 },
  { dimension: "caraKerja", direction: 1 },
  { dimension: "waktu", direction: -1 },
  { dimension: "waktu", direction: 1 },
  { dimension: "mode", direction: -1 },
  { dimension: "mode", direction: 1 },
];

export const scale = [
  { value: 1, label: "Sangat tidak sesuai denganku" },
  { value: 2, label: "Tidak sesuai" },
  { value: 3, label: "Netral" },
  { value: 4, label: "Sesuai" },
  { value: 5, label: "Sangat sesuai denganku" },
];

export type HabitVector = Record<DimensionKey, number>;

export const isLegacy = (answers: number[]) => answers.length === legacy.length;

const vectors = new WeakMap<number[], HabitVector>();

export function toVector(answers: number[]): HabitVector {
  const hit = vectors.get(answers);
  if (hit) return hit;
  const v = computeVector(answers);
  vectors.set(answers, v);
  return v;
}

function computeVector(answers: number[]): HabitVector {
  const key = isLegacy(answers) ? legacy : answers.length === questions.length ? questions : null;
  if (!key) throw new Error("Jawaban kuis harus 10");
  const sums: Record<DimensionKey, number[]> = { suasana: [], caraKerja: [], ritme: [], waktu: [], mode: [] };
  key.forEach((q, i) => {
    const a = answers[i];
    if (!(a >= 1 && a <= 5)) throw new Error(`Jawaban ${i + 1} di luar skala 1–5`);
    sums[q.dimension].push(((a - 3) / 2) * q.direction);
  });
  const avg = (xs: number[]) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : 0);
  return {
    suasana: avg(sums.suasana),
    caraKerja: avg(sums.caraKerja),
    ritme: avg(sums.ritme),
    waktu: avg(sums.waktu),
    mode: avg(sums.mode),
  };
}

export const sharedDims = (a: number[], b: number[]): DimensionKey[] =>
  isLegacy(a) || isLegacy(b) ? dimKeys.filter((d) => d !== "ritme") : dimKeys;

export type Personality = { name: string; description: string };

const flexible = (v: number) => Math.abs(v) < 0.25;

export function personalityOf(v: HabitVector): Personality {
  if (flexible(v.suasana) && flexible(v.caraKerja))
    return { name: "Adaptif", description: "Tidak condong ke cara tertentu; nyaman menyesuaikan diri dengan berbagai teman belajar." };
  const discuss = v.suasana >= 0;
  const together = v.caraKerja >= 0;
  if (!discuss && !together)
    return { name: "Fokus Mandiri", description: "Suka belajar dalam suasana hening, mengerjakan sendiri dulu, lalu bertukar catatan." };
  if (!discuss && together)
    return { name: "Rekan Tenang", description: "Suka belajar bareng dari awal, tapi dalam suasana yang tetap tenang." };
  if (discuss && !together)
    return { name: "Pemantik Diskusi", description: "Mengerjakan sendiri dulu, lalu paling semangat saat membahas dan membandingkan hasil." };
  return { name: "Kolaborator Aktif", description: "Paling paham materi saat dibahas bersama-sama sambil berdiskusi dari awal." };
}

export function poleLabel(dim: DimensionKey, value: number): string | null {
  if (flexible(value)) return null;
  return value < 0 ? dims[dim].low : dims[dim].high;
}
