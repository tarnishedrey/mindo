import { toVector } from "./quiz";
import { parts, slotLabel } from "./schedule";
import type { Mood, PactRule } from "./types";

export type PactPerson = { name: string; answers: number[]; mood: Mood | null };

type Candidate = PactRule & { weight: number };

const maxRules = 4;
const leans = (v: number) => (v <= -0.25 ? -1 : v >= 0.25 ? 1 : 0);
const opposite = (a: number, b: number) => leans(a) * leans(b) === -1;
const first = (name: string) => name.trim().split(/\s+/)[0] || name;

export function bestSlot(shared: string[], waktuA: number, waktuB: number): string | null {
  if (shared.length === 0) return null;
  const target = Math.max(-1, Math.min(1, (waktuA + waktuB) / 2));
  const position = (slot: string) => {
    const i = parts.findIndex((p) => p.key === slot.split("-")[1]);
    return i - 1;
  };
  return [...shared].sort((x, y) => Math.abs(position(x) - target) - Math.abs(position(y) - target))[0];
}

export function suggestPact(
  me: PactPerson,
  other: PactPerson,
  sharedSlots: string[],
  helpful: string[] = [],
): PactRule[] {
  const a = toVector(me.answers);
  const b = toVector(other.answers);
  const na = first(me.name);
  const nb = first(other.name);
  const pick = <T,>(cond: boolean, x: T, y: T) => (cond ? x : y);
  const out: Candidate[] = [];

  if (me.mood === "fokus" && other.mood === "fokus") {
    out.push({
      id: "quietBlocks",
      title: "Blok hening lebih panjang",
      detail: "2 × 40 menit belajar dalam hening, lalu 5 menit saling merangkum.",
      reason: "Kalian sama-sama memilih mood fokus tenang hari ini",
      weight: 1.6,
    });
  } else if (opposite(a.suasana, b.suasana)) {
    const quiet = pick(a.suasana < 0, na, nb);
    const talk = pick(a.suasana < 0, nb, na);
    out.push({
      id: "sandwich",
      title: "Format sandwich 25–10–25",
      detail: "25 menit belajar dalam hening, 10 menit diskusi, lalu 25 menit hening lagi.",
      reason: `${quiet} suka tenang, ${talk} suka diskusi`,
      weight: 1 + Math.abs(a.suasana - b.suasana) / 2,
    });
  } else if (leans(a.suasana) === 1 && leans(b.suasana) === 1) {
    out.push({
      id: "talkThrough",
      title: "Diskusi bebas, catat 3 poin",
      detail: "Bahas materi sambil ngobrol, lalu tulis 3 poin penting di akhir sesi.",
      reason: "Kalian sama-sama suka belajar sambil diskusi",
      weight: 0.7,
    });
  }

  const helper = me.mood === "bantu" ? na : other.mood === "bantu" ? nb : null;
  if (helper) {
    out.push({
      id: "explainFirst",
      title: "10 menit pertama untuk yang belum paham",
      detail: `${helper} menyampaikan bagian yang belum dipahami, lalu dibahas bersama.`,
      reason: `${helper} sedang butuh penjelasan hari ini`,
      weight: 1.5,
    });
  }

  if (opposite(a.caraKerja, b.caraKerja)) {
    const solo = pick(a.caraKerja < 0, na, nb);
    const together = pick(a.caraKerja < 0, nb, na);
    out.push({
      id: "soloFirst",
      title: "15 menit coba sendiri dulu",
      detail: "Kerjakan soal masing-masing selama 15 menit, lalu selesaikan bersama.",
      reason: `${solo} suka mandiri dulu, ${together} suka bareng dari awal`,
      weight: 1 + Math.abs(a.caraKerja - b.caraKerja) / 2,
    });
  }

  if (opposite(a.ritme, b.ritme)) {
    const planner = pick(a.ritme < 0, na, nb);
    const flow = pick(a.ritme < 0, nb, na);
    out.push({
      id: "planner",
      title: `${planner} pegang 3 target`,
      detail: `${planner} menentukan 3 target, ${flow} memilih urutannya. Sesi 90 menit, boleh diperpanjang.`,
      reason: `${planner} suka terencana, ${flow} suka mengalir`,
      weight: 1 + Math.abs(a.ritme - b.ritme) / 2,
    });
  }

  if (opposite(a.mode, b.mode)) {
    const offline = pick(a.mode > 0, na, nb);
    const online = pick(a.mode > 0, nb, na);
    out.push({
      id: "rapport",
      title: "Sesi pertama tatap muka",
      detail: "Ketemu langsung dulu supaya akrab, sesi berikutnya boleh online.",
      reason: `${offline} suka tatap muka, ${online} suka online`,
      weight: 0.9,
    });
  }

  const slot = bestSlot(sharedSlots, a.waktu, b.waktu);
  if (slot) {
    const morning = pick(a.waktu < 0, na, nb);
    const night = pick(a.waktu < 0, nb, na);
    out.push({
      id: "slot",
      title: `Jadwal tetap: ${slotLabel(slot)}`,
      detail: "Waktu luang bersama yang paling dekat dengan jam belajar terbaik kalian berdua.",
      reason: opposite(a.waktu, b.waktu) ? `${morning} suka pagi–siang, ${night} suka malam` : "Waktu luang kalian sama",
      weight: opposite(a.waktu, b.waktu) ? 1.2 : 0.8,
    });
  }

  if (out.length === 0) {
    out.push({
      id: "timebox",
      title: "Sesi 90 menit dengan 1 target",
      detail: "Sepakati 1 target di awal dan istirahat 5 menit setiap 45 menit.",
      reason: "Kebiasaan kalian sudah mirip",
      weight: 0.5,
    });
  }

  const liked = new Set(helpful);
  return out
    .map((r) => (liked.has(r.id) ? { ...r, weight: r.weight + 1, reason: `${r.reason} · membantu di sesi sebelumnya` } : r))
    .sort((x, y) => y.weight - x.weight)
    .slice(0, maxRules)
    .map(({ weight: _w, ...rule }) => rule);
}
