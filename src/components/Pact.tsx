"use client";

import { Check, Handshake, Plus } from "lucide-react";
import { useState } from "react";
import type { PactRule } from "@/lib/types";
import { cx } from "./ui";

export function PactRules({ rules, compact }: { rules: PactRule[]; compact?: boolean }) {
  return (
    <ol className="space-y-2">
      {rules.map((r, i) => (
        <li key={r.id} className="flex gap-2.5">
          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent-soft text-[11px] font-bold text-accent-ink">
            {i + 1}
          </span>
          <div className="min-w-0">
            <p className="text-[13px] font-semibold leading-snug text-ink">{r.title}</p>
            {r.detail && <p className="text-xs leading-snug text-muted">{r.detail}</p>}
            {!compact && r.reason && <p className="mt-0.5 text-[11px] text-accent-ink">{r.reason}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}

export function PactEditor({
  suggested,
  value,
  onChange,
  author,
}: {
  suggested: PactRule[];
  value: PactRule[];
  onChange: (rules: PactRule[]) => void;
  author: string;
}) {
  const [draft, setDraft] = useState("");
  const custom = value.filter((r) => !suggested.some((s) => s.id === r.id));
  const all = [...suggested, ...custom];
  const on = (id: string) => value.some((r) => r.id === id);
  const toggle = (rule: PactRule) => onChange(on(rule.id) ? value.filter((r) => r.id !== rule.id) : [...value, rule]);

  function add() {
    const title = draft.trim();
    if (!title) return;
    onChange([...value, { id: `custom-${Date.now().toString(36)}`, title, detail: "", reason: `Ditambahkan ${author}` }]);
    setDraft("");
  }

  return (
    <div className="rounded-[18px] border border-line bg-surface-2 p-3.5">
      <p className="flex items-center gap-1.5 text-sm font-semibold text-ink">
        <Handshake size={16} className="text-accent" /> Study Pact
      </p>
      <p className="mt-0.5 text-xs text-muted">Disusun dari perbedaan kebiasaan kalian. Hapus centang untuk melewati aturan.</p>
      <ul className="mt-3 space-y-2">
        {all.map((r) => (
          <li key={r.id}>
            <button
              type="button"
              role="checkbox"
              aria-checked={on(r.id)}
              onClick={() => toggle(r)}
              className={cx(
                "flex w-full items-start gap-2.5 rounded-[14px] border bg-surface p-3 text-left transition-colors",
                on(r.id) ? "border-brand/40" : "border-line opacity-60",
              )}
            >
              <span
                className={cx(
                  "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border",
                  on(r.id) ? "border-brand bg-brand text-white" : "border-line bg-surface",
                )}
              >
                {on(r.id) && <Check size={13} strokeWidth={3} />}
              </span>
              <span className="min-w-0">
                <span className="block text-[13px] font-semibold leading-snug">{r.title}</span>
                {r.detail && <span className="block text-xs leading-snug text-muted">{r.detail}</span>}
                <span className="mt-0.5 block text-[11px] text-accent-ink">{r.reason}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <div className="mt-2 flex gap-2">
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add();
            }
          }}
          maxLength={80}
          placeholder="Tambah aturan sendiri"
          className="h-10 min-w-0 flex-1 rounded-[12px] border border-line bg-surface px-3 text-sm outline-none focus:border-brand"
        />
        <button type="button" onClick={add} aria-label="Tambah aturan" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border border-line bg-surface text-brand hover:border-brand">
          <Plus size={18} />
        </button>
      </div>
    </div>
  );
}
