import type { Face } from "@/lib/streak";
import type { Mood } from "@/lib/types";

type Art = { size?: number; className?: string; lazy?: boolean };

export function Mondy({ face = "neutral", size = 120, className, lazy }: Art & { face?: Face }) {
  return (
    <img
      src={`/mondy/${face}.svg`}
      alt={`Mondy (${face})`}
      width={size}
      height={Math.round((size * 112) / 108)}
      decoding="async"
      loading={lazy ? "lazy" : undefined}
      className={className}
    />
  );
}

export function MoodMondy({ mood, size = 56, className, lazy }: Art & { mood: Mood }) {
  return (
    <img
      src={`/mondy/mood-${mood}.svg`}
      alt=""
      aria-hidden
      width={size}
      height={Math.round((size * 112) / 108)}
      decoding="async"
      loading={lazy ? "lazy" : undefined}
      className={className}
    />
  );
}

export function MondyPeek({ width = 180, className }: { width?: number; className?: string }) {
  return <img src="/mondy/peek.svg" alt="Mondy mengintip" width={width} height={Math.round((width * 114) / 165)} decoding="async" className={className} />;
}

export function MondyWave({ width = 300, className }: { width?: number; className?: string }) {
  return <img src="/mondy/wave.svg" alt="Mondy mengedipkan mata" width={width} height={Math.round((width * 213) / 305)} decoding="async" className={className} />;
}

export const faceLabel: Record<Face, string> = {
  neutral: "Mondy menunggu sesi pertama kalian",
  wink: "Mondy mulai semangat",
  happy: "Mondy senang kalian rutin belajar",
  love: "Mondy sayang kalian berdua",
};
