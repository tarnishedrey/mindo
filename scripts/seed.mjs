import { createClient } from "@supabase/supabase-js";
import { randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";

const url = process.env.SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const demoPassword = process.env.DEMO_PASSWORD;
if (!url || !serviceKey || !demoPassword) {
  console.error("Set SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY and DEMO_PASSWORD first.");
  process.exit(1);
}

const sb = createClient(url, serviceKey, { auth: { persistSession: false } });
const samples = JSON.parse(await readFile(new URL("../src/lib/sampleProfiles.json", import.meta.url), "utf8"));

const zone = "Asia/Jakarta";
const dayKey = (d) => new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
const today = dayKey(new Date());
const day = (n) => dayKey(new Date(Date.now() + n * 864e5));
const at = (n, time) => new Date(`${day(n)}T${time}:00+07:00`).toISOString();

async function ensureUser(email, password) {
  const { data, error } = await sb.auth.admin.createUser({ email, password, email_confirm: true });
  if (!error) return data.user.id;
  const { data: list, error: listError } = await sb.auth.admin.listUsers({ perPage: 1000 });
  if (listError) throw listError;
  const found = list.users.find((u) => u.email === email);
  if (!found) throw error;
  return found.id;
}

function check(error) {
  if (error) throw error;
}

const ids = {};
for (const s of samples) {
  const id = await ensureUser(`${s.key}@demo.mindo.test`, randomBytes(18).toString("base64url"));
  ids[s.key] = id;
  const { error } = await sb.from("profiles").upsert({
    id,
    full_name: s.fullName,
    university: s.university,
    city: s.city,
    faculty: s.faculty,
    study_program: s.studyProgram,
    year: s.year,
    bio: s.bio,
    courses: s.courses,
    availability: s.availability,
    quiz_answers: s.quizAnswers,
    mood: s.mood,
    mood_date: today,
    is_sample: true,
  });
  check(error);
  console.log(`sample: ${s.fullName}`);
}

const judgeEmail = "juri@demo.mindo.test";
const judge = await ensureUser(judgeEmail, demoPassword);
check(
  (
    await sb.from("profiles").upsert({
      id: judge,
      full_name: "Juri STACK",
      university: "Universitas Brawijaya",
      city: "Malang",
      faculty: "Fakultas Sains Teknologi dan Matematika",
      study_program: "Sains Data",
      year: 1,
      bio: "Akun demo untuk juri STACK 2026.",
      courses: ["Kalkulus", "Statistika Dasar"],
      availability: ["mon-malam", "wed-malam", "fri-malam", "sat-pagi"],
      quiz_answers: [2, 2, 2, 2, 4, 4, 4, 4, 4, 2],
      mood: null,
      mood_date: null,
      is_sample: false,
    })
  ).error,
);

check((await sb.from("connections").delete().or(`requester_id.eq.${judge},addressee_id.eq.${judge}`)).error);

const nadia = ids.sample01;
const bima = ids.sample02;
const { data: conn, error: connError } = await sb
  .from("connections")
  .insert({ requester_id: judge, addressee_id: nadia, status: "accepted", created_at: at(-4, "20:00") })
  .select()
  .single();
check(connError);
check((await sb.from("connections").insert({ requester_id: bima, addressee_id: judge, status: "pending", created_at: at(0, "07:30") })).error);

const pact = [
  { id: "sandwich", title: "Format sandwich 25–10–25", detail: "25 menit belajar dalam hening, 10 menit diskusi, lalu 25 menit hening lagi.", reason: "Nadia suka tenang, Juri suka diskusi" },
  { id: "soloFirst", title: "15 menit coba sendiri dulu", detail: "Kerjakan soal masing-masing selama 15 menit, lalu selesaikan bersama.", reason: "Nadia suka mandiri dulu, Juri suka bareng dari awal" },
  { id: "planner", title: "Nadia pegang 3 target", detail: "Nadia menentukan 3 target, Juri memilih urutannya. Sesi 90 menit, boleh diperpanjang.", reason: "Nadia suka terencana, Juri suka mengalir" },
  { id: "rapport", title: "Sesi pertama tatap muka", detail: "Ketemu langsung dulu supaya akrab, sesi berikutnya boleh online.", reason: "Nadia suka tatap muka, Juri suka online" },
];

const msg = (sender, when, body, extra = {}) => ({
  connection_id: conn.id,
  sender_id: sender,
  body,
  created_at: when,
  kind: "text",
  session: null,
  meta: null,
  ...extra,
});
const { data: first, error: firstError } = await sb
  .from("messages")
  .insert(
    msg(judge, at(-3, "19:05"), "Ajakan sesi belajar: Latihan soal limit Kalkulus", {
      kind: "session",
      session: { topic: "Latihan soal limit Kalkulus", date: day(-2), time: "19:00", mode: "offline", place: "Perpustakaan pusat lt. 2", pact },
    }),
  )
  .select()
  .single();
check(firstError);

const checkin = (who, n, time, helpful) =>
  msg(who, at(n, time), "Check-in", { kind: "checkin", meta: { day: day(n), ref: first.id, comfort: 4, followed: true, helpful } });

check(
  (
    await sb.from("messages").insert([
      msg(nadia, at(-4, "20:01"), "Hai! Nadia di sini. Makasih udah ngajak, ayo belajar bareng!"),
      msg(nadia, at(-3, "19:06"), "Setuju dengan Study Pact", { kind: "agree", meta: { ref: first.id } }),
      checkin(judge, -2, "21:00", ["sandwich"]),
      checkin(nadia, -2, "21:02", ["sandwich", "planner"]),
      msg(nadia, at(-2, "21:03"), "Seru! Format sandwich-nya bikin aku nggak kebanyakan ngobrol 😄"),
      checkin(nadia, -1, "20:40", ["planner"]),
      checkin(judge, -1, "20:45", ["sandwich"]),
      msg(nadia, at(-1, "21:10"), "Ajakan sesi belajar: Turunan dan aplikasinya", {
        kind: "session",
        session: { topic: "Turunan dan aplikasinya", date: day(1), time: "19:00", mode: "online", place: "meet.google.com/mindo-demo", pact },
      }),
      msg(nadia, at(-1, "21:11"), "Besok lanjut online ya, cek pact-nya dulu 🙏"),
    ])
  ).error,
);

console.log(`\nJudge account ready: ${judgeEmail} (password from DEMO_PASSWORD).`);
console.log(`It studies with Nadia Putri: streak 2 days up to ${day(-1)}, so checking in today makes it 3.`);
console.log("Run this script again on the day before judging to keep the streak fresh.");
