"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { getRepo } from "./data";
import { pairStats, type PairStats } from "./streak";
import type { Connection, Message, Profile } from "./types";

export type ConnectionState = "none" | "sent" | "incoming" | "connected" | "declined" | "blocked";

export function useConns(me: string) {
  const [connections, setConnections] = useState<Connection[]>([]);
  const [loaded, setLoaded] = useState(false);

  const reload = useCallback(async () => {
    try {
      setConnections(await getRepo().listConns());
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    void reload();
    return getRepo().onConnsChange(() => void reload());
  }, [reload]);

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

  return { connections, loaded, reload, withUser, stateWith, incoming };
}

export function useProfiles(ids: string[]) {
  const [map, setMap] = useState<Record<string, Profile>>({});
  const key = [...new Set(ids)].sort().join(",");

  useEffect(() => {
    if (!key) return;
    let alive = true;
    (async () => {
      const entries = await Promise.all(key.split(",").map(async (id) => [id, await getRepo().getProfile(id)] as const));
      if (alive) setMap(Object.fromEntries(entries.filter(([, p]) => p)) as Record<string, Profile>);
    })();
    return () => {
      alive = false;
    };
  }, [key]);

  return map;
}

export function useActivity() {
  const [msgs, setMsgs] = useState<Message[]>([]);
  const [loaded, setLoaded] = useState(false);

  const reload = useCallback(async () => {
    try {
      setMsgs(await getRepo().listActivity());
    } catch (e) {
      console.error("Aktivitas gagal dimuat", e);
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    void reload();
    const onFocus = () => void reload();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [reload]);

  const byConn = useMemo(() => {
    const map = new Map<string, Message[]>();
    msgs.forEach((m) => {
      if (!map.has(m.connectionId)) map.set(m.connectionId, []);
      map.get(m.connectionId)!.push(m);
    });
    return map;
  }, [msgs]);

  return { msgs, byConn, loaded, reload };
}

export type Pair = { conn: Connection; otherId: string; other?: Profile; msgs: Message[]; stats: PairStats };

export function usePairs(meId: string) {
  const conns = useConns(meId);
  const activity = useActivity();
  const accepted = conns.connections.filter((c) => c.status === "accepted");
  const otherOf = useCallback((c: Connection) => (c.requesterId === meId ? c.addresseeId : c.requesterId), [meId]);
  const people = useProfiles(conns.connections.map(otherOf));

  const pairs: Pair[] = accepted
    .map((conn) => {
      const otherId = otherOf(conn);
      const msgs = activity.byConn.get(conn.id) ?? [];
      return { conn, otherId, other: people[otherId], msgs, stats: pairStats(msgs, meId, otherId) };
    })
    .sort((a, b) => b.stats.streak - a.stats.streak || b.stats.xp - a.stats.xp);

  return { pairs, conns, activity, people, otherOf, loaded: conns.loaded && activity.loaded };
}
