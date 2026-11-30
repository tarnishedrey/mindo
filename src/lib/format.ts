import { todayKey } from "./mood";
import { shiftDay } from "./streak";

export const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? name;

export const fmtTime = (iso: string) => new Date(iso).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });

export function fmtDay(day: string, today = todayKey()): string {
  if (day === today) return "Hari ini";
  if (day === shiftDay(today, 1)) return "Besok";
  if (day === shiftDay(today, -1)) return "Kemarin";
  return new Date(`${day}T12:00:00`).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long" });
}

export const fmtToday = () => new Date().toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long" });

export function endTime(time: string, minutes: number): string {
  const [h, m] = time.split(":").map(Number);
  const total = (h * 60 + m + minutes) % (24 * 60);
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

export const dayOf = (iso: string) => todayKey(new Date(iso));
