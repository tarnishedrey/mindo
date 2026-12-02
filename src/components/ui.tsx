"use client";

import { ChevronRight, Search, X } from "lucide-react";
import Link from "next/link";
import { createPortal } from "react-dom";
import { useCallback, useEffect, useRef, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from "react";

const cx = (...xs: (string | false | null | undefined)[]) => xs.filter(Boolean).join(" ");

type Variant = "primary" | "secondary" | "soft" | "ghost" | "danger" | "destructive";
const variants: Record<Variant, string> = {
  primary: "bg-brand text-white hover:bg-brand-strong disabled:bg-brand/40",
  secondary: "bg-surface text-brand border border-brand/30 hover:border-brand disabled:opacity-50",
  soft: "bg-brand-soft text-brand hover:bg-[#efd8c2] disabled:opacity-50",
  ghost: "text-brand hover:bg-brand-soft disabled:opacity-50",
  danger: "bg-surface text-danger border border-line hover:border-danger disabled:opacity-50",
  destructive: "bg-danger text-white hover:bg-[#8f1c13] disabled:opacity-50",
};

type Size = "md" | "sm" | "icon";
const sizes: Record<Size, string> = {
  md: "h-12 px-5 text-[15px]",
  sm: "h-9 px-4 text-[13px]",
  icon: "h-10 w-10 text-sm",
};

const shape = "press inline-flex shrink-0 items-center justify-center gap-2 rounded-[14px] font-semibold";

export function Button({
  variant = "primary",
  size = "md",
  block,
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size; block?: boolean }) {
  return (
    <button
      {...props}
      className={cx(shape, "disabled:cursor-not-allowed", sizes[size], variants[variant], size === "sm" && "rounded-full", block && "w-full", className)}
    />
  );
}

export function ButtonLink({
  href,
  variant = "primary",
  size = "md",
  block,
  children,
}: {
  href: string;
  variant?: Variant;
  size?: Size;
  block?: boolean;
  children: ReactNode;
}) {
  return (
    <Link href={href} className={cx(shape, sizes[size], variants[variant], size === "sm" && "rounded-full", block && "w-full")}>
      {children}
    </Link>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold text-brand">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

const inputClass =
  "w-full rounded-[14px] border border-line bg-canvas px-4 text-[15px] text-ink placeholder:text-faint outline-none focus:border-brand focus:bg-surface focus:ring-2 focus:ring-brand/15";

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cx(inputClass, "h-12", props.className)} />;
}

export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={cx(inputClass, "min-h-24 py-3", props.className)} />;
}

export function FieldBox({
  icon,
  label,
  trailing,
  children,
}: {
  icon: ReactNode;
  label: string;
  trailing?: ReactNode;
  children: ReactNode;
}) {
  return (
    <label className="flex min-h-[64px] items-center gap-3 rounded-[16px] border border-line bg-surface px-4 py-2.5 transition-colors focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/15">
      <span className="shrink-0 text-brand">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-xs font-medium text-muted">{label}</span>
        {children}
      </span>
      {trailing}
    </label>
  );
}

export const boxInput = "block w-full bg-transparent text-[15px] font-medium text-ink outline-none placeholder:font-normal placeholder:text-faint";

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx("rounded-[20px] border border-line bg-surface p-4", className)}>{children}</div>;
}

export function Chip({ active, onClick, children }: { active?: boolean; onClick?: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cx(
        "h-8 shrink-0 rounded-full border px-3.5 text-[13px] font-medium transition-colors",
        active ? "border-brand bg-brand text-white" : "border-line bg-surface text-brand hover:border-brand",
      )}
    >
      {children}
    </button>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: { key: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex rounded-full bg-brand-soft p-1">
      {options.map((o) => (
        <button
          key={o.key}
          type="button"
          role="radio"
          aria-checked={value === o.key}
          onClick={() => onChange(o.key)}
          className={cx(
            "h-10 flex-1 rounded-full px-2 text-sm font-semibold transition-colors",
            value === o.key ? "bg-brand text-white shadow-sm" : "text-brand hover:bg-white/50",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function SearchField({
  value,
  onChange,
  onSubmit,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  onSubmit?: () => void;
  placeholder: string;
}) {
  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit?.();
      }}
      className="flex h-12 items-center gap-2.5 rounded-full border border-brand/30 bg-surface px-4 focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/15"
    >
      <Search size={18} className="shrink-0 text-brand" aria-hidden />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="h-full min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-muted"
      />
      {value && (
        <button type="button" onClick={() => onChange("")} aria-label="Hapus pencarian" className="rounded-full p-1 text-muted hover:text-brand">
          <X size={16} />
        </button>
      )}
    </form>
  );
}

export function ListRow({
  icon,
  title,
  subtitle,
  href,
  onClick,
  tone = "default",
  trailing,
}: {
  icon: ReactNode;
  title: string;
  subtitle?: string;
  href?: string;
  onClick?: () => void;
  tone?: "default" | "danger";
  trailing?: ReactNode;
}) {
  const body = (
    <>
      <span className={cx("shrink-0", tone === "danger" ? "text-danger" : "text-brand")}>{icon}</span>
      <span className="min-w-0 flex-1 text-left">
        <span className={cx("block truncate text-[15px] font-semibold", tone === "danger" ? "text-danger" : "text-brand")}>{title}</span>
        {subtitle && <span className="block truncate text-xs text-muted">{subtitle}</span>}
      </span>
      {trailing ?? (href && <ChevronRight size={18} className="shrink-0 text-muted" />)}
    </>
  );
  const cls = "flex min-h-[60px] w-full items-center gap-3.5 px-1 py-3";
  return href ? (
    <Link href={href} className={cls}>
      {body}
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={cls}>
      {body}
    </button>
  );
}

export function Tag({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "brand" | "accent" | "ok" }) {
  const tones = {
    neutral: "border border-line bg-surface text-muted",
    brand: "bg-brand-soft text-brand",
    accent: "bg-accent-soft text-accent-ink",
    ok: "bg-ok-soft text-ok",
  };
  return <span className={cx("inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold", tones[tone])}>{children}</span>;
}

export function Avatar({ name, size = 48 }: { name: string; size?: number }) {
  const initials = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
  return (
    <div
      aria-hidden
      className="flex shrink-0 items-center justify-center rounded-full bg-accent-soft font-bold text-brand"
      style={{ width: size, height: size, fontSize: size * 0.34 }}
    >
      {initials || "?"}
    </div>
  );
}

export function ScoreRing({ score, size = 56 }: { score: number; size?: number }) {
  const stroke = size >= 56 ? 5 : 4;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} aria-label={`Kecocokan ${score}%`}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--color-brand-soft)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--color-brand)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - score / 100)}
          className="ring-draw"
          style={{ "--len": c } as React.CSSProperties}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
        {size >= 56 ? (
          <>
            <span className="text-[17px] font-bold text-brand">{score}</span>
            <span className="mt-0.5 text-[9px] font-medium text-muted">% cocok</span>
          </>
        ) : (
          <span className="text-[13px] font-bold text-brand">{score}%</span>
        )}
      </div>
    </div>
  );
}

export function Spinner({ label = "Memuat…" }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-sm text-muted" role="status">
      <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-brand-soft border-t-brand" />
      {label}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cx("skeleton rounded-[14px]", className)} />;
}

export function ListSkeleton({ rows = 3, tall }: { rows?: number; tall?: boolean }) {
  return (
    <div className="space-y-2.5" role="status" aria-label="Memuat">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className={cx("flex items-center gap-3.5 rounded-[20px] border border-line bg-surface px-4", tall ? "py-4" : "py-3")}>
          <Skeleton className="h-11 w-11 shrink-0 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3.5 w-2/5 rounded-full" />
            <Skeleton className="h-3 w-3/5 rounded-full" />
            {tall && <Skeleton className="h-3 w-1/3 rounded-full" />}
          </div>
          {tall && <Skeleton className="h-14 w-14 shrink-0 rounded-full" />}
        </div>
      ))}
    </div>
  );
}

export function ErrorNote({ children }: { children: ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className="rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger">
      {children}
    </p>
  );
}

export function EmptyState({ title, body, action, art }: { title: string; body: string; action?: ReactNode; art?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-10 text-center">
      {art}
      <p className="mt-2 text-base font-bold text-brand">{title}</p>
      <p className="mt-1 text-sm text-muted">{body}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Progress({ value, tone = "accent", label }: { value: number; tone?: "accent" | "brand" | "ok"; label?: string }) {
  const fills = { accent: "bg-accent", brand: "bg-brand", ok: "bg-ok" };
  return (
    <div className="h-2 overflow-hidden rounded-full bg-brand-soft" role="progressbar" aria-label={label} aria-valuenow={Math.round(value * 100)} aria-valuemin={0} aria-valuemax={100}>
      <div className={cx("grow-x h-full rounded-full transition-[width] duration-500", fills[tone])} style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%` }} />
    </div>
  );
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <h2 className="text-[17px] font-bold">{children}</h2>
      {action}
    </div>
  );
}

export function Sheet({ title, subtitle, onClose, children }: { title: string; subtitle?: string; onClose: () => void; children: ReactNode }) {
  const [leaving, setLeaving] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const done = useRef(onClose);
  done.current = onClose;

  const close = useCallback(() => {
    setLeaving(true);
    setTimeout(() => done.current(), 190);
  }, []);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    panel.current?.focus({ preventScroll: true });
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [close]);

  if (typeof document === "undefined") return null;
  return createPortal(
    <div className="fixed inset-0 z-30 flex items-end">
      <div aria-hidden className={cx("absolute inset-0 bg-brand-strong/40", leaving ? "fade-out" : "fade-in")} onClick={close} />
      <div
        ref={panel}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cx(
          "pb-safe relative mx-auto max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-[28px] bg-surface px-5 pt-3 shadow-2xl outline-none",
          leaving ? "sheet-out" : "sheet-in",
        )}
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-line" aria-hidden />
        <div className="mb-5 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold">{title}</h2>
            {subtitle && <p className="mt-0.5 text-[13px] text-muted">{subtitle}</p>}
          </div>
          <button type="button" onClick={close} aria-label="Tutup" className="press -mr-1 flex h-9 w-9 items-center justify-center rounded-full border border-line text-brand hover:bg-canvas">
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}

export const order = (i: number) => ({ "--i": i }) as React.CSSProperties;

export { cx };
