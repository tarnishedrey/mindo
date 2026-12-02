import type { SupabaseClient, User } from "@supabase/supabase-js";
import type { AuthUser, BlockedUser, Connection, Message, MessageMeta, Mood, Profile, ReportReason, StudySession } from "../types";
import { activityKinds, RepoError, type MessageExtra, type ProfileInput, type Repo } from "./repo";

type ProfileRow = {
  id: string;
  full_name: string;
  university: string;
  city: string;
  faculty: string;
  study_program: string;
  year: number;
  bio: string;
  courses: string[];
  availability: string[];
  quiz_answers: number[] | null;
  mood: Mood | null;
  mood_date: string | null;
  is_sample: boolean;
  created_at: string;
};
type ConnectionRow = { id: string; requester_id: string; addressee_id: string; status: Connection["status"]; created_at: string };
type MessageRow = {
  id: string;
  connection_id: string;
  sender_id: string;
  body: string;
  kind: Message["kind"];
  session: StudySession | null;
  meta: MessageMeta | null;
  created_at: string;
};

const toProfile = (r: ProfileRow): Profile => ({
  id: r.id,
  fullName: r.full_name,
  university: r.university,
  city: r.city,
  faculty: r.faculty,
  studyProgram: r.study_program,
  year: r.year,
  bio: r.bio,
  courses: r.courses ?? [],
  availability: r.availability ?? [],
  quizAnswers: r.quiz_answers,
  mood: r.mood ?? null,
  moodDate: r.mood_date ?? null,
  isSample: r.is_sample,
  createdAt: r.created_at,
});
const toConnection = (r: ConnectionRow): Connection => ({
  id: r.id,
  requesterId: r.requester_id,
  addresseeId: r.addressee_id,
  status: r.status,
  createdAt: r.created_at,
});
const toMessage = (r: MessageRow): Message => ({
  id: r.id,
  connectionId: r.connection_id,
  senderId: r.sender_id,
  body: r.body,
  kind: r.kind,
  session: r.session,
  meta: r.meta ?? null,
  createdAt: r.created_at,
});

const toUser = (u: User): AuthUser => ({
  id: u.id,
  email: u.email ?? "",
  name: String(u.user_metadata?.full_name ?? u.user_metadata?.name ?? ""),
});

function fail(error: { message: string } | null, friendly: string): asserts error is null {
  if (error) throw new RepoError(`${friendly} (${error.message})`);
}

export class SupabaseRepo implements Repo {
  readonly mode = "supabase" as const;
  private client: Promise<SupabaseClient> | null = null;

  constructor(
    private url: string,
    private anonKey: string,
  ) {}

  private sb(): Promise<SupabaseClient> {
    this.client ??= import("@supabase/supabase-js").then(({ createClient }) => createClient(this.url, this.anonKey));
    return this.client;
  }

  private later(start: (sb: SupabaseClient) => () => void) {
    let stop: (() => void) | null = null;
    let dead = false;
    void this.sb().then((sb) => {
      if (!dead) stop = start(sb);
    });
    return () => {
      dead = true;
      stop?.();
    };
  }

  private async uid(): Promise<string> {
    const sb = await this.sb();
    const { data } = await sb.auth.getSession();
    const id = data.session?.user.id;
    if (!id) throw new RepoError("Kamu perlu masuk dulu.");
    return id;
  }

  async getUser(): Promise<AuthUser | null> {
    const sb = await this.sb();
    const { data } = await sb.auth.getSession();
    const u = data.session?.user;
    return u ? toUser(u) : null;
  }

  onAuthChange(cb: (user: AuthUser | null) => void) {
    return this.later((sb) => {
      const { data } = sb.auth.onAuthStateChange((_e, session) => {
        const u = session?.user;
        cb(u ? toUser(u) : null);
      });
      return () => data.subscription.unsubscribe();
    });
  }

  async signUp(email: string, password: string) {
    const sb = await this.sb();
    const { data, error } = await sb.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: typeof window !== "undefined" ? `${window.location.origin}/onboarding` : undefined },
    });
    fail(error, "Pendaftaran gagal");
    return { needsConfirm: !data.session };
  }

  async signIn(email: string, password: string) {
    const sb = await this.sb();
    const { error } = await sb.auth.signInWithPassword({ email, password });
    if (error) throw new RepoError("Email atau kata sandi salah, atau email belum dikonfirmasi.");
  }

  async signInGoogle(next: string) {
    const sb = await this.sb();
    const { error } = await sb.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/login?next=${encodeURIComponent(next)}`,
        queryParams: { prompt: "select_account" },
      },
    });
    if (error) throw new RepoError("Login Google gagal. Coba lagi.");
  }

  async signOut() {
    const sb = await this.sb();
    await sb.auth.signOut();
  }

  async getMe() {
    const user = await this.getUser();
    if (!user) return null;
    return this.getProfile(user.id);
  }

  async saveMe(input: ProfileInput) {
    const sb = await this.sb();
    const id = await this.uid();
    const row = {
      id,
      full_name: input.fullName,
      university: input.university,
      city: input.city,
      faculty: input.faculty,
      study_program: input.studyProgram,
      year: input.year,
      bio: input.bio,
      courses: input.courses,
      availability: input.availability,
      quiz_answers: input.quizAnswers,
    };
    const { data, error } = await sb.from("profiles").upsert(row).select().single();
    fail(error, "Profil gagal disimpan");
    return toProfile(data as ProfileRow);
  }

  async saveMood(mood: Mood | null, day: string) {
    const sb = await this.sb();
    const id = await this.uid();
    const { data, error } = await sb
      .from("profiles")
      .update({ mood, mood_date: mood ? day : null })
      .eq("id", id)
      .select()
      .single();
    fail(error, "Mood gagal disimpan");
    return toProfile(data as ProfileRow);
  }

  async getProfile(id: string) {
    const sb = await this.sb();
    const { data, error } = await sb.from("profiles").select("*").eq("id", id).maybeSingle();
    fail(error, "Profil gagal dimuat");
    return data ? toProfile(data as ProfileRow) : null;
  }

  async getProfiles(ids: string[]) {
    const sb = await this.sb();
    if (ids.length === 0) return [];
    const { data, error } = await sb.from("profiles").select("*").in("id", ids);
    fail(error, "Profil gagal dimuat");
    return (data as ProfileRow[]).map(toProfile);
  }

  async listProfiles() {
    const sb = await this.sb();
    const { data, error } = await sb.from("profiles").select("*").not("quiz_answers", "is", null).limit(500);
    fail(error, "Daftar mahasiswa gagal dimuat");
    return (data as ProfileRow[]).map(toProfile);
  }

  async listConns() {
    const sb = await this.sb();
    const { data, error } = await sb.from("connections").select("*").order("created_at", { ascending: false });
    fail(error, "Koneksi gagal dimuat");
    return (data as ConnectionRow[]).map(toConnection);
  }

  async connect(toId: string) {
    const sb = await this.sb();
    const me = await this.uid();
    const { data, error } = await sb
      .from("connections")
      .insert({ requester_id: me, addressee_id: toId })
      .select()
      .single();
    if (error?.code === "23505") throw new RepoError("Kalian sudah pernah terhubung atau ada permintaan yang menunggu.");
    fail(error, "Permintaan gagal dikirim");
    return toConnection(data as ConnectionRow);
  }

  async respond(connectionId: string, accept: boolean) {
    const sb = await this.sb();
    const { error } = await sb
      .from("connections")
      .update({ status: accept ? "accepted" : "declined" })
      .eq("id", connectionId);
    fail(error, "Gagal menjawab permintaan");
  }

  onConnsChange(cb: () => void) {
    return this.later((sb) => {
      const channel = sb
        .channel(`connections-${Math.random().toString(36).slice(2)}`)
        .on("postgres_changes", { event: "*", schema: "public", table: "connections" }, () => cb())
        .subscribe();
      return () => void sb.removeChannel(channel);
    });
  }

  async listMsgs(connectionId: string) {
    const sb = await this.sb();
    const { data, error } = await sb
      .from("messages")
      .select("*")
      .eq("connection_id", connectionId)
      .order("created_at", { ascending: true })
      .limit(500);
    fail(error, "Pesan gagal dimuat");
    return (data as MessageRow[]).map(toMessage);
  }

  async listActivity() {
    const sb = await this.sb();
    const { data, error } = await sb
      .from("messages")
      .select("*")
      .in("kind", activityKinds)
      .order("created_at", { ascending: true })
      .limit(1000);
    fail(error, "Aktivitas gagal dimuat");
    return (data as MessageRow[]).map(toMessage);
  }

  async sendMsg(connectionId: string, body: string, extra: MessageExtra = {}) {
    const sb = await this.sb();
    const me = await this.uid();
    const { session = null, meta = null } = extra;
    const kind = extra.kind ?? (session ? "session" : "text");
    const { data, error } = await sb
      .from("messages")
      .insert({ connection_id: connectionId, sender_id: me, body, kind, session, meta })
      .select()
      .single();
    fail(error, "Pesan gagal dikirim");
    return toMessage(data as MessageRow);
  }

  onMsg(connectionId: string, cb: (m: Message) => void) {
    return this.later((sb) => {
      const channel = sb
        .channel(`messages-${connectionId}`)
        .on(
          "postgres_changes",
          { event: "INSERT", schema: "public", table: "messages", filter: `connection_id=eq.${connectionId}` },
          (payload) => cb(toMessage(payload.new as MessageRow)),
        )
        .subscribe();
      return () => void sb.removeChannel(channel);
    });
  }

  async block(userId: string) {
    const sb = await this.sb();
    const { error } = await sb.rpc("block_user", { target: userId });
    fail(error, "Gagal memblokir");
  }

  async unblock(userId: string) {
    const sb = await this.sb();
    const { error } = await sb.rpc("unblock_user", { target: userId });
    fail(error, "Gagal membuka blokir");
  }

  async listBlocked(): Promise<BlockedUser[]> {
    const sb = await this.sb();
    const { data, error } = await sb.rpc("my_blocks");
    fail(error, "Daftar blokir gagal dimuat");
    return ((data ?? []) as { id: string; full_name: string; university: string }[]).map((r) => ({
      id: r.id,
      fullName: r.full_name,
      university: r.university,
    }));
  }

  async report(userId: string, reason: ReportReason, details: string) {
    const sb = await this.sb();
    const { error } = await sb.from("reports").insert({ reported_id: userId, reason, details: details.trim() });
    fail(error, "Laporan gagal dikirim");
  }
}
