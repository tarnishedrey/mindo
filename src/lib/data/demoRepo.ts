import { rank, overlap } from "../matching";
import { todayKey } from "../mood";
import { suggestPact } from "../pact";
import samples from "../sampleProfiles.json";
import { currentSession, shiftDay } from "../streak";
import type { AuthUser, BlockedUser, Connection, Message, MessageKind, Mood, Profile, ReportReason } from "../types";
import { activityKinds, RepoError, type MessageExtra, type ProfileInput, type Repo } from "./repo";

type DemoUser = { id: string; email: string; password: string };
type Store = {
  version: 2;
  users: DemoUser[];
  sessionUserId: string | null;
  profiles: Profile[];
  connections: Connection[];
  messages: Message[];
  blocks: { blocker: string; blocked: string }[];
  reports: { id: string; reporter: string; reported: string; reason: ReportReason; details: string; createdAt: string }[];
};

const storeKey = "mindo-demo-v2";
const replyDelay = 1200;
const judgeEmail = "juri@demo.mindo.test";
const judgePartner = "sample01";

const now = () => new Date().toISOString();
const uid = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
const at = (day: string, time: string) => new Date(`${day}T${time}:00`).toISOString();

function freshStore(): Store {
  const created = new Date(Date.now() - 7 * 864e5).toISOString();
  return {
    version: 2,
    users: [],
    sessionUserId: null,
    profiles: samples.map((s) => ({
      id: s.key,
      fullName: s.fullName,
      university: s.university,
      city: s.city,
      faculty: s.faculty,
      studyProgram: s.studyProgram,
      year: s.year,
      bio: s.bio,
      courses: s.courses,
      availability: s.availability,
      quizAnswers: s.quizAnswers,
      mood: s.mood as Mood,
      moodDate: null,
      isSample: true,
      createdAt: created,
    })),
    connections: [],
    messages: [],
    blocks: [],
    reports: [],
  };
}

const replies = [
  "Boleh banget! Kamu biasanya paling enak belajar jam berapa?",
  "Siap, aku juga lagi butuh teman buat bahas materi ini 😄",
  "Oke, nanti aku bawa rangkuman bab kemarin ya.",
  "Sip, kabari aja kalau mau mulai.",
];

export class DemoRepo implements Repo {
  readonly mode = "demo" as const;
  private authListeners = new Set<(u: AuthUser | null) => void>();
  private connListeners = new Set<() => void>();
  private msgListeners = new Map<string, Set<(m: Message) => void>>();

  private load(): Store {
    try {
      const raw = localStorage.getItem(storeKey);
      if (raw) {
        const parsed = JSON.parse(raw) as Store;
        if (parsed.version === 2) return { ...parsed, blocks: parsed.blocks ?? [], reports: parsed.reports ?? [] };
      }
    } catch {
    }
    return freshStore();
  }

  private save(s: Store) {
    try {
      localStorage.setItem(storeKey, JSON.stringify(s));
    } catch {
    }
  }

  private me(s: Store): string {
    if (!s.sessionUserId) throw new RepoError("Kamu perlu masuk dulu.");
    return s.sessionUserId;
  }

  private blockedBetween(s: Store, a: string, b: string) {
    return s.blocks.some((x) => (x.blocker === a && x.blocked === b) || (x.blocker === b && x.blocked === a));
  }

  private hidden(s: Store, id: string) {
    return !!s.sessionUserId && this.blockedBetween(s, s.sessionUserId, id);
  }

  private emitAuth(u: AuthUser | null) {
    this.authListeners.forEach((cb) => cb(u));
  }
  private emitConns() {
    this.connListeners.forEach((cb) => cb());
  }
  private emitMsg(m: Message) {
    this.msgListeners.get(m.connectionId)?.forEach((cb) => cb(m));
  }

  async getUser() {
    const s = this.load();
    const u = s.users.find((x) => x.id === s.sessionUserId);
    return u ? { id: u.id, email: u.email, name: "" } : null;
  }

  onAuthChange(cb: (u: AuthUser | null) => void) {
    this.authListeners.add(cb);
    return () => {
      this.authListeners.delete(cb);
    };
  }

  async signUp(email: string, password: string) {
    const s = this.load();
    const e = email.trim().toLowerCase();
    if (s.users.some((u) => u.email === e)) throw new RepoError("Email ini sudah terdaftar. Silakan masuk.");
    const user = { id: uid(), email: e, password };
    s.users.push(user);
    s.sessionUserId = user.id;
    this.save(s);
    this.emitAuth({ id: user.id, email: e, name: "" });
    return { needsConfirm: false };
  }

  async signIn(email: string, password: string) {
    const s = this.load();
    const e = email.trim().toLowerCase();
    const user = s.users.find((u) => u.email === e && u.password === password);
    if (!user) throw new RepoError("Email atau kata sandi salah.");
    s.sessionUserId = user.id;
    this.save(s);
    this.emitAuth({ id: user.id, email: e, name: "" });
  }

  async signInGoogle() {
    throw new RepoError("Login Google tidak tersedia di mode demo.");
  }

  async signOut() {
    const s = this.load();
    s.sessionUserId = null;
    this.save(s);
    this.emitAuth(null);
  }

  async getMe() {
    const s = this.load();
    if (!s.sessionUserId) return null;
    return s.profiles.find((p) => p.id === s.sessionUserId) ?? null;
  }

  async saveMe(input: ProfileInput) {
    const s = this.load();
    const id = this.me(s);
    const existing = s.profiles.find((p) => p.id === id);
    const profile: Profile = {
      ...input,
      id,
      mood: existing?.mood ?? null,
      moodDate: existing?.moodDate ?? null,
      isSample: false,
      createdAt: existing?.createdAt ?? now(),
    };
    s.profiles = existing ? s.profiles.map((p) => (p.id === id ? profile : p)) : [...s.profiles, profile];
    const firstQuiz = !existing?.quizAnswers && !!profile.quizAnswers;
    if (firstQuiz && s.users.find((u) => u.id === id)?.email === judgeEmail) this.seedHistory(s, profile);
    this.save(s);
    if (firstQuiz) this.sendWelcome(id);
    return profile;
  }

  async saveMood(mood: Mood | null, day: string) {
    const s = this.load();
    const id = this.me(s);
    const p = s.profiles.find((x) => x.id === id);
    if (!p) throw new RepoError("Lengkapi profil dulu.");
    p.mood = mood;
    p.moodDate = mood ? day : null;
    this.save(s);
    return p;
  }

  async getProfile(id: string) {
    const s = this.load();
    if (this.hidden(s, id)) return null;
    return s.profiles.find((p) => p.id === id) ?? null;
  }

  async getProfiles(ids: string[]) {
    const s = this.load();
    const want = new Set(ids);
    return s.profiles.filter((p) => want.has(p.id) && !this.hidden(s, p.id));
  }

  async listProfiles() {
    const s = this.load();
    return s.profiles.filter((p) => p.quizAnswers && !this.hidden(s, p.id));
  }

  async listConns() {
    const s = this.load();
    const me = this.me(s);
    return s.connections
      .filter((c) => c.requesterId === me || c.addresseeId === me)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async connect(toId: string) {
    const s = this.load();
    const me = this.me(s);
    if (toId === me) throw new RepoError("Tidak bisa terhubung dengan diri sendiri.");
    if (this.blockedBetween(s, me, toId)) throw new RepoError("Tidak bisa mengajak akun ini.");
    const exists = s.connections.some(
      (c) => (c.requesterId === me && c.addresseeId === toId) || (c.requesterId === toId && c.addresseeId === me),
    );
    if (exists) throw new RepoError("Kalian sudah pernah terhubung atau ada permintaan yang menunggu.");
    const conn: Connection = { id: uid(), requesterId: me, addresseeId: toId, status: "pending", createdAt: now() };
    s.connections.push(conn);
    this.save(s);
    this.emitConns();
    if (s.profiles.find((p) => p.id === toId)?.isSample) this.autoAccept(conn.id, toId);
    return conn;
  }

  async respond(connectionId: string, accept: boolean) {
    const s = this.load();
    const me = this.me(s);
    const c = s.connections.find((x) => x.id === connectionId);
    if (!c || c.addresseeId !== me) throw new RepoError("Permintaan tidak ditemukan.");
    c.status = accept ? "accepted" : "declined";
    this.save(s);
    this.emitConns();
  }

  onConnsChange(cb: () => void) {
    this.connListeners.add(cb);
    return () => {
      this.connListeners.delete(cb);
    };
  }

  async listMsgs(connectionId: string) {
    return this.load()
      .messages.filter((m) => m.connectionId === connectionId)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }

  async listActivity() {
    const s = this.load();
    const me = this.me(s);
    const mine = new Set(
      s.connections.filter((c) => c.status === "accepted" && [c.requesterId, c.addresseeId].includes(me)).map((c) => c.id),
    );
    return s.messages
      .filter((m) => mine.has(m.connectionId) && activityKinds.includes(m.kind))
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }

  async sendMsg(connectionId: string, body: string, extra: MessageExtra = {}) {
    const s = this.load();
    const me = this.me(s);
    const c = s.connections.find((x) => x.id === connectionId);
    if (!c || c.status !== "accepted" || ![c.requesterId, c.addresseeId].includes(me))
      throw new RepoError("Kalian belum terhubung.");
    const msg: Message = {
      id: uid(),
      connectionId,
      senderId: me,
      body,
      kind: extra.kind ?? (extra.session ? "session" : "text"),
      session: extra.session ?? null,
      meta: extra.meta ?? null,
      createdAt: now(),
    };
    s.messages.push(msg);
    this.save(s);
    this.emitMsg(msg);
    const other = c.requesterId === me ? c.addresseeId : c.requesterId;
    if (s.profiles.find((p) => p.id === other)?.isSample) this.autoReply(msg, other);
    return msg;
  }

  onMsg(connectionId: string, cb: (m: Message) => void) {
    if (!this.msgListeners.has(connectionId)) this.msgListeners.set(connectionId, new Set());
    this.msgListeners.get(connectionId)!.add(cb);
    return () => {
      this.msgListeners.get(connectionId)?.delete(cb);
    };
  }

  async block(userId: string) {
    const s = this.load();
    const me = this.me(s);
    if (userId === me) throw new RepoError("Tidak bisa memblokir akun ini.");
    if (!s.blocks.some((x) => x.blocker === me && x.blocked === userId)) s.blocks.push({ blocker: me, blocked: userId });
    s.connections.forEach((c) => {
      if ([c.requesterId, c.addresseeId].includes(me) && [c.requesterId, c.addresseeId].includes(userId)) c.status = "blocked";
    });
    this.save(s);
    this.emitConns();
  }

  async unblock(userId: string) {
    const s = this.load();
    const me = this.me(s);
    s.blocks = s.blocks.filter((x) => !(x.blocker === me && x.blocked === userId));
    if (!s.blocks.some((x) => x.blocker === userId && x.blocked === me)) {
      const gone = new Set(
        s.connections
          .filter((c) => c.status === "blocked" && [c.requesterId, c.addresseeId].includes(me) && [c.requesterId, c.addresseeId].includes(userId))
          .map((c) => c.id),
      );
      s.connections = s.connections.filter((c) => !gone.has(c.id));
      s.messages = s.messages.filter((m) => !gone.has(m.connectionId));
    }
    this.save(s);
    this.emitConns();
  }

  async listBlocked(): Promise<BlockedUser[]> {
    const s = this.load();
    const me = this.me(s);
    return s.blocks
      .filter((x) => x.blocker === me)
      .map((x) => s.profiles.find((p) => p.id === x.blocked))
      .filter((p): p is Profile => !!p)
      .map((p) => ({ id: p.id, fullName: p.fullName, university: p.university }));
  }

  async report(userId: string, reason: ReportReason, details: string) {
    const s = this.load();
    const me = this.me(s);
    if (userId === me) throw new RepoError("Tidak bisa melaporkan diri sendiri.");
    s.reports.push({ id: uid(), reporter: me, reported: userId, reason, details: details.trim().slice(0, 500), createdAt: now() });
    this.save(s);
  }

  private pushMsg(connectionId: string, senderId: string, body: string, kind: MessageKind = "text", meta: Message["meta"] = null) {
    const s = this.load();
    const msg: Message = { id: uid(), connectionId, senderId, body, kind, session: null, meta, createdAt: now() };
    s.messages.push(msg);
    this.save(s);
    this.emitMsg(msg);
  }

  private autoAccept(connectionId: string, sampleId: string) {
    setTimeout(() => {
      const s = this.load();
      const c = s.connections.find((x) => x.id === connectionId);
      if (!c || c.status !== "pending") return;
      c.status = "accepted";
      this.save(s);
      this.emitConns();
      const name = s.profiles.find((p) => p.id === sampleId)?.fullName.split(" ")[0] ?? "Aku";
      this.pushMsg(connectionId, sampleId, `Hai! ${name} di sini. Makasih udah ngajak, ayo belajar bareng!`);
    }, replyDelay);
  }

  private autoReply(msg: Message, sampleId: string) {
    if (msg.kind === "agree") return;
    setTimeout(() => {
      const id = msg.connectionId;
      if (msg.kind === "session") {
        this.pushMsg(id, sampleId, "Setuju dengan Study Pact", "agree", { ref: msg.id });
        this.pushMsg(id, sampleId, "Jadwalnya cocok, aku ikut! Pact-nya juga oke 👍");
        return;
      }
      if (msg.kind === "checkin") {
        const all = this.load().messages.filter((m) => m.connectionId === id);
        const pact = currentSession(all, msg.meta?.day)?.session?.pact ?? [];
        this.pushMsg(id, sampleId, "Check-in", "checkin", {
          day: msg.meta?.day,
          ref: msg.meta?.ref,
          comfort: 4,
          followed: msg.meta?.followed ?? true,
          helpful: pact.slice(0, 1).map((r) => r.id),
        });
        this.pushMsg(id, sampleId, "Aku juga sudah check-in. Streak kita aman! 🔥");
        return;
      }
      const count = this.load().messages.filter((m) => m.connectionId === id && m.kind === "text").length;
      this.pushMsg(id, sampleId, replies[count % replies.length]);
    }, replyDelay);
  }

  private sendWelcome(userId: string) {
    setTimeout(() => {
      const s = this.load();
      if (s.sessionUserId !== userId) return;
      const me = s.profiles.find((p) => p.id === userId);
      if (!me) return;
      const taken = new Set(s.connections.flatMap((c) => [c.requesterId, c.addresseeId]));
      const candidates = s.profiles.filter((p) => p.isSample && !taken.has(p.id) && !this.blockedBetween(s, userId, p.id));
      const sample = rank(me, candidates)[0]?.profile;
      if (!sample) return;
      s.connections.push({ id: uid(), requesterId: sample.id, addresseeId: userId, status: "pending", createdAt: now() });
      this.save(s);
      this.emitConns();
    }, 4000);
  }

  private seedHistory(s: Store, me: Profile) {
    const partner = s.profiles.find((p) => p.id === judgePartner);
    if (!partner?.quizAnswers || !me.quizAnswers) return;
    const today = todayKey();
    const day = (n: number) => shiftDay(today, n);
    const connId = uid();
    const shared = overlap(me.availability, partner.availability);
    const pact = suggestPact(
      { name: me.fullName, answers: me.quizAnswers, mood: null },
      { name: partner.fullName, answers: partner.quizAnswers, mood: null },
      shared,
    );
    const helpful = pact.slice(0, 1).map((r) => r.id);
    const msg = (senderId: string, when: string, body: string, extra: Partial<Message> = {}): Message => ({
      id: uid(), connectionId: connId, senderId, body, kind: "text", session: null, meta: null, createdAt: when, ...extra,
    });
    const first = msg(me.id, at(day(-3), "19:05"), "Ajakan sesi belajar: Latihan soal limit Kalkulus", {
      kind: "session",
      session: { topic: "Latihan soal limit Kalkulus", date: day(-2), time: "19:00", mode: "offline", place: "Perpustakaan pusat lt. 2", pact },
    });
    const next = msg(partner.id, at(day(-1), "21:10"), "Ajakan sesi belajar: Turunan dan aplikasinya", {
      kind: "session",
      session: { topic: "Turunan dan aplikasinya", date: day(1), time: "19:00", mode: "online", place: "meet.google.com/mindo-demo", pact },
    });
    const checkin = (who: string, d: number, time: string) =>
      msg(who, at(day(d), time), "Check-in", { kind: "checkin", meta: { day: day(d), ref: first.id, comfort: 4, followed: true, helpful } });

    s.connections.push({ id: connId, requesterId: me.id, addresseeId: partner.id, status: "accepted", createdAt: at(day(-4), "20:00") });
    s.messages.push(
      msg(partner.id, at(day(-4), "20:01"), "Hai! Nadia di sini. Makasih udah ngajak, ayo belajar bareng!"),
      first,
      msg(partner.id, at(day(-3), "19:06"), "Setuju dengan Study Pact", { kind: "agree", meta: { ref: first.id } }),
      checkin(me.id, -2, "21:00"),
      checkin(partner.id, -2, "21:02"),
      msg(partner.id, at(day(-2), "21:03"), "Seru! Pact-nya bikin sesi kita lebih teratur 😄"),
      checkin(partner.id, -1, "20:40"),
      checkin(me.id, -1, "20:45"),
      next,
      msg(partner.id, at(day(-1), "21:11"), "Besok lanjut online ya, cek pact-nya dulu 🙏"),
    );
  }
}

export function resetDemo() {
  try {
    localStorage.removeItem(storeKey);
  } catch {
  }
}
