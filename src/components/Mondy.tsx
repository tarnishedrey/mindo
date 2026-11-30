import type { Face } from "@/lib/streak";

export function Mondy({ face = "neutral", size = 120, className }: { face?: Face; size?: number; className?: string }) {
  return <img src={`/mondy/${face}.svg`} alt={`Mondy (${face})`} width={size} height={Math.round((size * 112) / 108)} className={className} />;
}

export function MondyPeek({ width = 180, className }: { width?: number; className?: string }) {
  return <img src="/mondy/peek.svg" alt="Mondy mengintip" width={width} height={Math.round((width * 114) / 165)} className={className} />;
}

export const faceLabel: Record<Face, string> = {
  neutral: "Mondy menunggu sesi pertama kalian",
  wink: "Mondy mulai semangat",
  happy: "Mondy senang kalian rutin belajar",
  love: "Mondy sayang kalian berdua",
};
