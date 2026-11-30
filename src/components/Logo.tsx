export function Logo({ size = 28 }: { size?: number }) {
  return <img src="/brand/logo.svg" alt="Mindo" height={size} width={Math.round((size * 959) / 234)} />;
}
