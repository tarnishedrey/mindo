import type { AuthUser, BlockedUser, Connection, Message, MessageKind, MessageMeta, Mood, Profile, ReportReason, StudySession } from "../types";

export type ProfileInput = Omit<Profile, "id" | "createdAt" | "isSample" | "mood" | "moodDate">;

export type MessageExtra = { kind?: MessageKind; session?: StudySession; meta?: MessageMeta };

export interface Repo {
  readonly mode: "supabase" | "demo";

  getUser(): Promise<AuthUser | null>;
  onAuthChange(cb: (user: AuthUser | null) => void): () => void;
  signUp(email: string, password: string): Promise<{ needsConfirm: boolean }>;
  signIn(email: string, password: string): Promise<void>;
  signInGoogle(next: string): Promise<void>;
  signOut(): Promise<void>;

  getMe(): Promise<Profile | null>;
  saveMe(input: ProfileInput): Promise<Profile>;
  saveMood(mood: Mood | null, day: string): Promise<Profile>;
  getProfile(id: string): Promise<Profile | null>;
  getProfiles(ids: string[]): Promise<Profile[]>;
  listProfiles(): Promise<Profile[]>;

  listConns(): Promise<Connection[]>;
  connect(toId: string): Promise<Connection>;
  respond(connectionId: string, accept: boolean): Promise<void>;
  onConnsChange(cb: () => void): () => void;

  listMsgs(connectionId: string): Promise<Message[]>;
  listActivity(): Promise<Message[]>;
  sendMsg(connectionId: string, body: string, extra?: MessageExtra): Promise<Message>;
  onMsg(connectionId: string, cb: (m: Message) => void): () => void;

  block(userId: string): Promise<void>;
  unblock(userId: string): Promise<void>;
  listBlocked(): Promise<BlockedUser[]>;
  report(userId: string, reason: ReportReason, details: string): Promise<void>;
}

export const activityKinds: MessageKind[] = ["session", "agree", "checkin"];

export class RepoError extends Error {}
