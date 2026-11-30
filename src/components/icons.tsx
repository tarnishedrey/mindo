import type { Mood } from "@/lib/types";
import { moodPaths } from "./moodPaths";

type IconProps = { size?: number; active?: boolean; className?: string };

export function MoodIcon({ mood, size = 22, className }: { mood: Mood; size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 35 35" aria-hidden className={className}>
      <path fill="currentColor" fillRule="evenodd" d={moodPaths[mood]} />
    </svg>
  );
}

function Frame({ size = 24, className, children }: IconProps & { children: React.ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={className}
    >
      {children}
    </svg>
  );
}

const solid = (active?: boolean) => (active ? "currentColor" : "none");

export function HomeIcon({ active, ...p }: IconProps) {
  return (
    <Frame {...p}>
      <path d="M4 10.4c0-.7.3-1.3.8-1.7l5.6-4.6a2.5 2.5 0 0 1 3.2 0l5.6 4.6c.5.4.8 1 .8 1.7v7.1a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z" fill={solid(active)} />
      <path d="M12 15.5v2" stroke={active ? "#fff" : "currentColor"} strokeWidth={1.8} />
    </Frame>
  );
}

export function MatchIcon({ active, ...p }: IconProps) {
  const f = solid(active);
  return (
    <Frame {...p}>
      <circle cx="7" cy="5.2" r="2.1" fill={f} />
      <circle cx="17" cy="5.2" r="2.1" fill={f} />
      <path d="M8.2 13.3H6a2.4 2.4 0 0 1 0-4.8h2.6" fill={f} />
      <path d="M15.8 13.3H18a2.4 2.4 0 0 0 0-4.8h-2.6" fill={f} />
      <circle cx="12" cy="11.2" r="2.5" fill={f} />
      <ellipse cx="12" cy="18.6" rx="3.4" ry="2" fill={f} />
    </Frame>
  );
}

export function ChatIcon({ active, ...p }: IconProps) {
  const dot = active ? "#fff" : "currentColor";
  return (
    <Frame {...p}>
      <path d="M4 7.5a3.5 3.5 0 0 1 3.5-3.5h9A3.5 3.5 0 0 1 20 7.5v7a3.5 3.5 0 0 1-3.5 3.5h-2.6L12 20.4 10.1 18H7.5A3.5 3.5 0 0 1 4 14.5z" fill={solid(active)} />
      <path d="M8.6 11h.01M12 11h.01M15.4 11h.01" stroke={dot} strokeWidth={2.2} />
    </Frame>
  );
}

export function MondyIcon({ active, ...p }: IconProps) {
  return (
    <Frame {...p}>
      <path d="M14.6 3.5 9.2 12.2a.6.6 0 0 0 .5.9h3.6l-1 7.2c0 .3.4.4.5.2l5.4-8.7a.6.6 0 0 0-.5-.9h-3.6l1-7.2c0-.3-.4-.4-.5-.2z" fill={solid(active)} />
      <path d="M3.5 6h4M3.5 10h2.8M3.5 14h2.8M3.5 18h4" />
    </Frame>
  );
}

export function ProfileIcon({ active, ...p }: IconProps) {
  const f = solid(active);
  return (
    <Frame {...p}>
      <circle cx="12" cy="12" r="8.6" />
      <circle cx="12" cy="9.8" r="2.8" fill={f} />
      <path d="M6.7 18.3c1.2-1.8 3.1-2.8 5.3-2.8s4.1 1 5.3 2.8" fill={f} />
    </Frame>
  );
}
