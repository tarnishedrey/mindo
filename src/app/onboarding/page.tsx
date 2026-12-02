"use client";

import { ArrowRight, Building2, Check, FileText, GraduationCap, Layers, MapPin, UserRound } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState, type FormEvent, type ReactNode } from "react";
import { BackButton, PlainShell } from "@/components/AppShell";
import { useAuth } from "@/components/AuthProvider";
import { HabitBars } from "@/components/HabitBars";
import { Logo } from "@/components/Logo";
import { Confetti } from "@/components/Motion";
import { ScheduleGrid } from "@/components/ScheduleGrid";
import { TagInput } from "@/components/TagInput";
import { Button, Card, ErrorNote, Field, FieldBox, Spinner, Tag, Textarea, boxInput, cx } from "@/components/ui";
import { getRepo, RepoError, type ProfileInput } from "@/lib/data";
import { personalityOf, questions, scale, toVector } from "@/lib/quiz";

type Step = "profile" | "academic" | "schedule" | "quiz" | "result";
const order: Step[] = ["profile", "academic", "schedule", "quiz", "result"];
const setup: Step[] = ["profile", "academic", "schedule"];

const campuses = [
  "Universitas Brawijaya",
  "Universitas Negeri Malang",
  "Universitas Indonesia",
  "Institut Teknologi Bandung",
  "Universitas Airlangga",
  "Institut Teknologi Sepuluh Nopember",
  "Universitas Padjadjaran",
  "Universitas Gadjah Mada",
  "Universitas Diponegoro",
  "Universitas Jember",
  "Universitas Lampung",
];

const empty: ProfileInput = {
  fullName: "",
  university: "",
  city: "",
  faculty: "",
  studyProgram: "",
  year: 1,
  bio: "",
  courses: [],
  availability: [],
  quizAnswers: null,
};

function Heading({ title, body }: { title: string; body: string }) {
  return (
    <>
      <h1 className="text-[26px] font-bold leading-tight tracking-tight">{title}</h1>
      <p className="mt-2 text-[15px] leading-snug text-muted">{body}</p>
    </>
  );
}

function Footer({ children }: { children: ReactNode }) {
  return (
    <div className="mt-auto space-y-3 pt-8">
      {children}
      <div className="flex justify-center pt-4">
        <Logo size={24} />
      </div>
    </div>
  );
}

function Onboarding() {
  const { user, profile, loading, refreshProfile } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const editStep = params.get("edit") as Step | null;
  const editing = !!editStep && !!profile?.quizAnswers;

  const [step, setStep] = useState<Step>("profile");
  const [form, setForm] = useState<ProfileInput>(empty);
  const [answers, setAnswers] = useState<(number | null)[]>(Array(questions.length).fill(null));
  const [qIndex, setQIndex] = useState(0);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [picking, setPicking] = useState(false);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (hydrated) return;
    if (profile) {
      const { id: _id, createdAt: _c, isSample: _s, mood: _m, moodDate: _d, ...rest } = profile;
      setForm(rest);
      if (profile.quizAnswers?.length === questions.length) setAnswers(profile.quizAnswers);
    } else if (user.name) {
      setForm((f) => ({ ...f, fullName: user.name }));
    }
    if (editStep && order.includes(editStep)) setStep(editStep);
    setHydrated(true);
  }, [loading, user, profile, editStep, hydrated, router]);

  if (loading || !user || !hydrated) return <Spinner />;

  const set = <K extends keyof ProfileInput>(k: K, v: ProfileInput[K]) => setForm((f) => ({ ...f, [k]: v }));

  async function save(next: ProfileInput) {
    setBusy(true);
    setError("");
    try {
      await getRepo().saveMe(next);
      await refreshProfile();
      return true;
    } catch (e) {
      setError(e instanceof RepoError ? e.message : "Gagal menyimpan. Coba lagi.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function finishEdit(next: ProfileInput) {
    if (await save(next)) router.replace("/me");
  }

  function submitProfile(e: FormEvent) {
    e.preventDefault();
    if (form.fullName.trim().length < 2) return setError("Isi nama lengkapmu.");
    if (!form.university.trim() || !form.city.trim()) return setError("Isi kampus dan kota.");
    setError("");
    if (editing) return void finishEdit(form);
    setStep("academic");
  }

  function submitAcademic(e: FormEvent) {
    e.preventDefault();
    setError("");
    setStep("schedule");
  }

  function submitSchedule() {
    if (form.availability.length === 0) return setError("Pilih minimal satu waktu luang.");
    setError("");
    if (editing) return void finishEdit(form);
    setQIndex(0);
    setStep("quiz");
  }

  async function answer(value: number) {
    if (picking) return;
    const next = [...answers];
    next[qIndex] = value;
    setAnswers(next);
    setPicking(true);
    await new Promise((r) => setTimeout(r, 180));
    setPicking(false);
    if (qIndex < questions.length - 1) {
      setQIndex(qIndex + 1);
      return;
    }
    const complete = { ...form, quizAnswers: next as number[] };
    setForm(complete);
    if (await save(complete)) setStep("result");
  }

  const back = () => {
    setError("");
    if (step === "quiz" && qIndex > 0) return setQIndex(qIndex - 1);
    if (editing || step === "profile") return router.back();
    setStep(order[order.indexOf(step) - 1]);
  };

  const quiz = step === "quiz";
  const progress = quiz ? (qIndex + 1) / questions.length : (setup.indexOf(step) + 1) / setup.length;
  const counter = quiz ? `${qIndex + 1} dari ${questions.length}` : `${setup.indexOf(step) + 1} dari ${setup.length}`;
  const showBar = step !== "result" && !(editing && !quiz);

  const profileFields = (
    <div className="space-y-3">
      <FieldBox icon={<UserRound size={22} />} label="Nama lengkap">
        <input className={boxInput} value={form.fullName} onChange={(e) => set("fullName", e.target.value)} autoComplete="name" required placeholder="Reyhan Wafii" />
      </FieldBox>
      <FieldBox icon={<GraduationCap size={22} />} label="Kampus">
        <input className={boxInput} list="universities" value={form.university} onChange={(e) => set("university", e.target.value)} placeholder="Universitas Brawijaya" required />
      </FieldBox>
      <datalist id="universities">
        {campuses.map((u) => (
          <option key={u} value={u} />
        ))}
      </datalist>
      <FieldBox icon={<MapPin size={22} />} label="Kota kampus">
        <input className={boxInput} value={form.city} onChange={(e) => set("city", e.target.value)} placeholder="Malang" required />
      </FieldBox>
      <Field label="Tentang kamu (opsional)">
        <Textarea value={form.bio} maxLength={280} onChange={(e) => set("bio", e.target.value)} placeholder="Contoh: Lagi berjuang di Kalkulus, suka bikin rangkuman." />
      </Field>
    </div>
  );

  const academicFields = (
    <div className="space-y-3">
      <FieldBox icon={<Building2 size={22} />} label="Fakultas">
        <input className={boxInput} value={form.faculty} onChange={(e) => set("faculty", e.target.value)} placeholder="Fakultas Sains Teknologi dan Matematika" />
      </FieldBox>
      <FieldBox icon={<FileText size={22} />} label="Program studi">
        <input className={boxInput} value={form.studyProgram} onChange={(e) => set("studyProgram", e.target.value)} placeholder="Sains Data" />
      </FieldBox>
      <FieldBox icon={<Layers size={22} />} label="Tahun ke-">
        <input
          className={boxInput}
          type="number"
          inputMode="numeric"
          min={1}
          max={8}
          value={form.year}
          onChange={(e) => set("year", Math.min(8, Math.max(1, Number(e.target.value) || 1)))}
        />
      </FieldBox>
      <Field label="Mata kuliah yang ingin dipelajari bareng">
        <TagInput value={form.courses} onChange={(v) => set("courses", v)} />
      </Field>
    </div>
  );

  return (
    <PlainShell>
      {step !== "result" && (
        <header className="flex items-center gap-3 px-5 pt-5">
          <BackButton />
          {showBar && (
            <>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-brand-soft" role="progressbar" aria-label={counter} aria-valuenow={Math.round(progress * 100)} aria-valuemin={0} aria-valuemax={100}>
                <div className="h-full rounded-full bg-brand transition-[width] duration-300" style={{ width: `${progress * 100}%` }} />
              </div>
              <span className="w-16 text-right text-xs font-semibold text-brand">{counter}</span>
            </>
          )}
        </header>
      )}

      <div className="flex flex-1 flex-col px-6 pb-6 pt-6">
        {step === "profile" && (
          <form onSubmit={submitProfile} className="flex flex-1 flex-col">
            <Heading title={editing ? "Edit profil" : "Kenalan dulu"} body="Profil ini yang dilihat calon teman belajarmu." />
            <div className="mt-6">{profileFields}</div>
            {editing && <div className="mt-6">{academicFields}</div>}
            <Footer>
              <ErrorNote>{error}</ErrorNote>
              <Button type="submit" block disabled={busy}>
                {editing ? "Simpan" : "Lanjut"} {!editing && <ArrowRight size={18} />}
              </Button>
            </Footer>
          </form>
        )}

        {step === "academic" && (
          <form onSubmit={submitAcademic} className="flex flex-1 flex-col">
            <Heading title="Info akademik" body="Membantu Mindo menemukan teman yang belajar materi yang sama." />
            <div className="mt-6">{academicFields}</div>
            <Footer>
              <ErrorNote>{error}</ErrorNote>
              <Button type="submit" block>
                Lanjut <ArrowRight size={18} />
              </Button>
            </Footer>
          </form>
        )}

        {step === "schedule" && (
          <div className="flex flex-1 flex-col">
            <Heading title="Kapan kamu biasanya luang?" body="Pilih semua waktu yang biasanya bisa dipakai belajar bareng." />
            <div className="mt-6">
              <ScheduleGrid value={form.availability} onChange={(v) => set("availability", v)} />
            </div>
            <p className="mt-3 text-xs text-muted">{form.availability.length} waktu dipilih</p>
            <Footer>
              <ErrorNote>{error}</ErrorNote>
              <Button block onClick={submitSchedule} disabled={busy}>
                {editing ? "Simpan" : "Lanjut ke kuis"} {!editing && <ArrowRight size={18} />}
              </Button>
            </Footer>
          </div>
        )}

        {step === "quiz" && (
          <div className="flex flex-1 flex-col">
            <Heading title="Kuis cara belajar" body="Pilih jawaban yang paling menggambarkan dirimu saat belajar bareng." />
            <div key={qIndex} className="animate-rise mt-6 border-t border-line pt-6">
              <p className="text-center text-lg font-bold leading-snug text-brand">{questions[qIndex].text}</p>
              <div className="mt-6 space-y-2.5" role="radiogroup" aria-label={`Pertanyaan ${qIndex + 1}`}>
                {scale.map((s) => (
                  <button
                    key={s.value}
                    role="radio"
                    aria-checked={answers[qIndex] === s.value}
                    disabled={busy}
                    onClick={() => void answer(s.value)}
                    className={cx(
                      "press flex min-h-[52px] w-full items-center justify-center rounded-[14px] border px-4 text-[15px] font-semibold",
                      answers[qIndex] === s.value ? "border-brand bg-brand text-white" : "border-brand/30 bg-surface text-brand hover:border-brand hover:bg-accent-soft",
                    )}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
            <Footer>
              <ErrorNote>{error}</ErrorNote>
            </Footer>
          </div>
        )}

        {step === "result" && form.quizAnswers && (
          <Result answers={form.quizAnswers} onDone={() => router.replace(editing ? "/me" : "/discover")} editing={editing} />
        )}
      </div>
    </PlainShell>
  );
}

function Result({ answers, onDone, editing }: { answers: number[]; onDone: () => void; editing: boolean }) {
  const v = toVector(answers);
  const p = personalityOf(v);
  return (
    <div className="animate-rise flex flex-1 flex-col">
      <div className="flex justify-end">
        <Logo size={26} />
      </div>
      <div className="mt-6 flex flex-col items-center text-center">
        <div className="relative">
          <div className="animate-pop flex h-24 w-24 items-center justify-center rounded-full bg-accent-soft text-brand">
            <Check size={44} strokeWidth={3} />
          </div>
          <Confetti />
        </div>
        <h1 className="mt-5 text-[28px] font-bold">{editing ? "Kuis tersimpan!" : "Semua siap! 🎉"}</h1>
        <p className="mt-2 text-[15px] text-muted">Study personality kamu:</p>
        <Tag tone="brand">{p.name}</Tag>
        <p className="mt-3 text-sm text-muted">{p.description}</p>
      </div>
      <Card className="mt-6">
        <HabitBars mine={v} />
      </Card>
      <div className="mt-auto pt-8">
        <Button block onClick={onDone}>
          {editing ? "Kembali ke profil" : "Cari teman belajar"} {!editing && <ArrowRight size={18} />}
        </Button>
      </div>
    </div>
  );
}

export default function OnboardingPage() {
  return (
    <Suspense fallback={<Spinner />}>
      <Onboarding />
    </Suspense>
  );
}
