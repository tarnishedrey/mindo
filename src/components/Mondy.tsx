import type { Face } from "@/lib/streak";

const art: Partial<Record<Face | "peek", string>> = {};

const eyes: Record<Face, React.ReactNode> = {
  neutral: (
    <>
      <circle cx="46" cy="58" r="7" fill="#fff" />
      <circle cx="74" cy="58" r="7" fill="#fff" />
      <circle cx="47" cy="59" r="3.5" fill="#2a1a10" />
      <circle cx="75" cy="59" r="3.5" fill="#2a1a10" />
    </>
  ),
  wink: (
    <>
      <circle cx="46" cy="58" r="7" fill="#fff" />
      <circle cx="47" cy="59" r="3.5" fill="#2a1a10" />
      <path d="M67 59q7-6 14 0" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" fill="none" />
    </>
  ),
  happy: (
    <>
      <path d="M39 60q7-8 14 0" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" fill="none" />
      <path d="M67 60q7-8 14 0" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" fill="none" />
    </>
  ),
  love: (
    <>
      <path d="M46 66l-7-7a4.2 4.2 0 0 1 7-4.6 4.2 4.2 0 0 1 7 4.6z" fill="#f3a3a3" />
      <path d="M74 66l-7-7a4.2 4.2 0 0 1 7-4.6 4.2 4.2 0 0 1 7 4.6z" fill="#f3a3a3" />
    </>
  ),
};

const mouths: Record<Face, React.ReactNode> = {
  neutral: <path d="M55 74h10" stroke="#fff" strokeWidth="3" strokeLinecap="round" />,
  wink: <path d="M53 72q7 6 14 0" stroke="#fff" strokeWidth="3" strokeLinecap="round" fill="none" />,
  happy: <path d="M52 71q8 11 16 0z" fill="#fff" />,
  love: <path d="M51 70q9 13 18 0z" fill="#fff" />,
};

export function Mondy({ face = "neutral", size = 120, className }: { face?: Face; size?: number; className?: string }) {
  const src = art[face];
  if (src) return <img src={src} alt={`Mondy (${face})`} width={size} height={size} className={className} />;
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" role="img" aria-label={`Mondy (${face})`} className={className}>
      <ellipse cx="60" cy="108" rx="30" ry="5" fill="#3f2614" opacity="0.12" />
      <path d="M33 34l4-16 13 11zM87 34l-4-16-13 11z" fill="#5c381f" />
      <path d="M60 22c26 0 40 20 40 45s-15 39-40 39-40-14-40-39 14-45 40-45z" fill="#5c381f" />
      <ellipse cx="60" cy="86" rx="20" ry="15" fill="#f6e4d3" opacity="0.18" />
      <ellipse cx="35" cy="72" rx="6" ry="4" fill="#e08a2e" opacity="0.55" />
      <ellipse cx="85" cy="72" rx="6" ry="4" fill="#e08a2e" opacity="0.55" />
      {eyes[face]}
      {mouths[face]}
    </svg>
  );
}

export const faceLabel: Record<Face, string> = {
  neutral: "Mondy menunggu sesi pertama kalian",
  wink: "Mondy mulai semangat",
  happy: "Mondy senang kalian rutin belajar",
  love: "Mondy sayang kalian berdua",
};
