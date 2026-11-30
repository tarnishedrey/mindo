export function Logo({ size = 28 }: { size?: number }) {
  return (
    <span className="inline-flex items-center gap-2 font-bold tracking-tight text-brand" style={{ fontSize: size * 0.8 }}>
      <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
        <rect width="32" height="32" rx="10" fill="var(--color-brand)" />
        <circle cx="12.5" cy="14" r="5" fill="var(--color-brand-soft)" />
        <circle cx="19.5" cy="18" r="5" fill="var(--color-accent)" />
      </svg>
      mindo
    </span>
  );
}
