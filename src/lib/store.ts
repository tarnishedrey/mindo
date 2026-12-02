"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";

type Entry = { data?: unknown; error?: unknown; at: number; promise?: Promise<unknown> };

const entries = new Map<string, Entry>();
const subs = new Map<string, Set<() => void>>();
const fetchers = new Map<string, () => Promise<unknown>>();

const emit = (key: string) => subs.get(key)?.forEach((f) => f());

export const peek = <T,>(key: string) => entries.get(key)?.data as T | undefined;

export function put<T>(key: string, data: T) {
  entries.set(key, { data, at: Date.now() });
  emit(key);
}

export function update<T>(key: string, fn: (d: T | undefined) => T) {
  put(key, fn(peek<T>(key)));
}

export function load<T>(key: string, fetcher?: () => Promise<T>): Promise<T> {
  const run = (fetcher ?? fetchers.get(key)) as (() => Promise<T>) | undefined;
  const e = entries.get(key);
  if (e?.promise) return e.promise as Promise<T>;
  if (!run) return Promise.resolve(e?.data as T);
  const promise = run().then(
    (data) => {
      put(key, data);
      return data;
    },
    (error) => {
      entries.set(key, { ...entries.get(key), error, at: Date.now(), promise: undefined });
      emit(key);
      throw error;
    },
  );
  entries.set(key, { ...(e ?? { at: 0 }), promise });
  return promise;
}

export function stale(prefix: string) {
  for (const [k, e] of entries) {
    if (!k.startsWith(prefix)) continue;
    entries.set(k, { ...e, at: 0 });
    if (subs.get(k)?.size) void load(k).catch(() => {});
  }
}

export function drop(prefix: string) {
  for (const k of [...entries.keys()]) if (k.startsWith(prefix)) entries.delete(k);
}

export function clearStore() {
  entries.clear();
}

export function subscribe(key: string, cb: () => void) {
  let set = subs.get(key);
  if (!set) subs.set(key, (set = new Set()));
  set.add(cb);
  return () => {
    set!.delete(cb);
  };
}

export function useQuery<T>(key: string | null, fetcher: () => Promise<T>, maxAge = 30_000) {
  const sub = useCallback((cb: () => void) => (key ? subscribe(key, cb) : () => {}), [key]);
  const snap = () => (key ? entries.get(key) : undefined);
  const entry = useSyncExternalStore(sub, snap, () => undefined);

  useEffect(() => {
    if (!key) return;
    fetchers.set(key, fetcher);
    const e = entries.get(key);
    if (!e || (!e.promise && Date.now() - e.at > maxAge)) void load(key, fetcher).catch(() => {});
  }, [key]);

  const reload = useCallback(() => (key ? load<T>(key, fetcher).catch(() => undefined) : Promise.resolve(undefined)), [key]);

  return {
    data: entry?.data as T | undefined,
    error: entry?.error,
    ready: entry?.data !== undefined || entry?.error !== undefined,
    reload,
  };
}
