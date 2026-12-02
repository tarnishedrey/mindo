"use client";

import { useCallback, useEffect, useMemo, useSyncExternalStore } from "react";
import { getRepo } from "./data";
import { load, peek, put, subscribe, useQuery } from "./store";
import { pairStats, type PairStats } from "./streak";
import type { Connection, Message, Profile } from "./types";

export type ConnectionState = "none" | "sent" | "incoming" | "connected" | "declined" | "blocked";

const listConns = () => getRepo().listConns();
const listActivity = () => getRepo().listActivity();

let watchers = 0;
let unwatch: (() => void) | null = null;
let release: ReturnType<typeof setTimeout> | null = null;

function watchConns() {
  if (release) clearTimeout(release);
  release = null;
  watchers += 1;
  if (!unwatch) unwatch = getRepo().onConnsChange(() => void load("conns", listConns).catch(() => {}));
  return () => {
    watchers -= 1;
    if (watchers > 0) return;
    release = setTimeout(() => {
      unwatch?.();
      unwatch = null;
    }, 5000);
  };
}

export function useConns(me: string) {
  const q = useQuery("conns", listConns, 20_000);
  useEffect(() => watchConns(), []);
  const connections = useMemo(() => q.data ?? [], [q.data]);

  const withUser = (otherId: string) =>
    connections.find(
      (c) => (c.requesterId === me && c.addresseeId === otherId) || (c.requesterId === otherId && c.addresseeId === me),
    );

  const stateWith = (otherId: string): ConnectionState => {
    const c = withUser(otherId);
    if (!c) return "none";
    if (c.status === "accepted") return "connected";
    if (c.status === "declined") return "declined";
    if (c.status === "blocked") return "blocked";
    return c.requesterId === me ? "sent" : "incoming";
  };

  const incoming = connections.filter((c) => c.addresseeId === me && c.status === "pending");

  return { connections, loaded: q.ready, reload: q.reload, withUser, stateWith, incoming };
}


const pending = new Set<string>();
let version = 0;
const bump = () => {
  version += 1;
  put("pver", version);
};

const seed = (list: Profile[]) => {
  list.forEach((p) => put(`p:${p.id}`, p));
  bump();
  return list;
};

export function useProfileList() {
  const q = useQuery("profiles", () => getRepo().listProfiles().then(seed), 60_000);
  return { profiles: q.data ?? null, error: q.error, reload: q.reload };
}


function fetchProfiles(ids: string[]) {
  const missing = ids.filter((id) => peek(`p:${id}`) === undefined && !pending.has(id));
  if (missing.length === 0) return;
  missing.forEach((id) => pending.add(id));
  getRepo()
    .getProfiles(missing)
    .then((list) => {
      const found = new Set(list.map((p) => p.id));
      list.forEach((p) => put(`p:${p.id}`, p));
      missing.filter((id) => !found.has(id)).forEach((id) => put(`p:${id}`, null));
    })
    .catch(() => {})
    .finally(() => {
      missing.forEach((id) => pending.delete(id));
      bump();
    });
}

export function useProfiles(ids: string[]) {
  const key = [...new Set(ids.filter(Boolean))].sort().join(",");
  const ver = useSyncExternalStore(
    useCallback((cb: () => void) => subscribe("pver", cb), []),
    () => peek<number>("pver") ?? 0,
    () => 0,
  );

  useEffect(() => {
    if (key) fetchProfiles(key.split(","));
  }, [key]);

  return useMemo(() => {
    const map: Record<string, Profile> = {};
    if (key)
      key.split(",").forEach((id) => {
        const p = peek<Profile | null>(`p:${id}`);
        if (p) map[id] = p;
      });
    return map;
  }, [key, ver]);
}

export function useProfile(id: string) {
  const map = useProfiles(id ? [id] : []);
  const known = useSyncExternalStore(
    useCallback((cb: () => void) => subscribe("pver", cb), []),
    () => peek(`p:${id}`) !== undefined,
    () => false,
  );
  return { profile: map[id] ?? null, ready: known || !!map[id] };
}

export function useActivity() {
  const q = useQuery("activity", listActivity, 15_000);

  useEffect(() => {
    const onFocus = () => void load("activity", listActivity).catch(() => {});
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, []);

  const msgs = useMemo(() => q.data ?? [], [q.data]);
  const byConn = useMemo(() => {
    const map = new Map<string, Message[]>();
    msgs.forEach((m) => {
      if (!map.has(m.connectionId)) map.set(m.connectionId, []);
      map.get(m.connectionId)!.push(m);
    });
    return map;
  }, [msgs]);

  return { msgs, byConn, loaded: q.ready, reload: q.reload };
}

export type Pair = { conn: Connection; otherId: string; other?: Profile; msgs: Message[]; stats: PairStats };

export function usePairs(meId: string) {
  const conns = useConns(meId);
  const activity = useActivity();
  const otherOf = useCallback((c: Connection) => (c.requesterId === meId ? c.addresseeId : c.requesterId), [meId]);
  const people = useProfiles(conns.connections.map(otherOf));

  const pairs: Pair[] = useMemo(
    () =>
      conns.connections
        .filter((c) => c.status === "accepted")
        .map((conn) => {
          const otherId = otherOf(conn);
          const msgs = activity.byConn.get(conn.id) ?? [];
          return { conn, otherId, other: people[otherId], msgs, stats: pairStats(msgs, meId, otherId) };
        })
        .sort((a, b) => b.stats.streak - a.stats.streak || b.stats.xp - a.stats.xp),
    [conns.connections, activity.byConn, people, otherOf, meId],
  );

  return { pairs, conns, activity, people, otherOf, loaded: conns.loaded && activity.loaded };
}
