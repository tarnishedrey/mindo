export type Mood = "fokus" | "diskusi" | "produktif" | "santai" | "bantu";

export type Profile = {
  id: string;
  fullName: string;
  university: string;
  city: string;
  faculty: string;
  studyProgram: string;
  year: number;
  bio: string;
  courses: string[];
  availability: string[];
  quizAnswers: number[] | null;
  mood: Mood | null;
  moodDate: string | null;
  isSample?: boolean;
  createdAt: string;
};

export type ConnectionStatus = "pending" | "accepted" | "declined" | "blocked";

export type Connection = {
  id: string;
  requesterId: string;
  addresseeId: string;
  status: ConnectionStatus;
  createdAt: string;
};

export type PactRule = { id: string; title: string; detail: string; reason: string };

export type StudySession = {
  date: string;
  time: string;
  mode: "online" | "offline";
  place: string;
  topic: string;
  duration?: number;
  pact?: PactRule[];
};

export type MessageKind = "text" | "session" | "agree" | "checkin";

export type MessageMeta = {
  ref?: string;
  day?: string;
  comfort?: number;
  followed?: boolean;
  helpful?: string[];
};

export type Message = {
  id: string;
  connectionId: string;
  senderId: string;
  body: string;
  kind: MessageKind;
  session: StudySession | null;
  meta: MessageMeta | null;
  createdAt: string;
};

export type AuthUser = { id: string; email: string; name: string };

export type ReportReason = "spam" | "pelecehan" | "tidak_pantas" | "palsu" | "lainnya";

export type BlockedUser = { id: string; fullName: string; university: string };
