export type Status = "yeni" | "tekrar" | "ogrenildi";
export type ExamTrack = "lgs" | "yks";

export interface WrongQuestion {
  id: string;
  exam: ExamTrack;
  text: string;
  image?: string;
  subject: string;
  topic: string;
  source: string;
  reason: string;
  difficulty: 1 | 2 | 3;
  note: string;
  status: Status;
  createdAt: number;
  reviewAt?: number;
  attempts: number;
  masteredAt?: number;
  activity: number[];
}

export interface SubjectDef {
  key: string;
  label: string;
  color: string;
  exams: ExamTrack[];
}

export const SUBJECTS: SubjectDef[] = [
  { key: "mat", label: "Matematik", color: "#2e5be3", exams: ["lgs", "yks"] },
  { key: "tur", label: "Türkçe", color: "#d2407a", exams: ["lgs", "yks"] },
  { key: "ing", label: "İngilizce", color: "#6741d9", exams: ["lgs", "yks"] },
  { key: "din", label: "Din Kültürü", color: "#3d5a9e", exams: ["lgs", "yks"] },
  { key: "fen", label: "Fen Bilimleri", color: "#5d8f2f", exams: ["lgs"] },
  { key: "ink", label: "İnkılap Tarihi", color: "#b0413e", exams: ["lgs"] },
  { key: "fiz", label: "Fizik", color: "#0e8a7d", exams: ["yks"] },
  { key: "kim", label: "Kimya", color: "#dd7f06", exams: ["yks"] },
  { key: "biy", label: "Biyoloji", color: "#3b9a46", exams: ["yks"] },
  { key: "tar", label: "Tarih", color: "#a66400", exams: ["yks"] },
  { key: "cog", label: "Coğrafya", color: "#2e9bb5", exams: ["yks"] },
  { key: "fel", label: "Felsefe", color: "#862e9c", exams: ["yks"] },
];

export const EXAMS: { key: ExamTrack; label: string; hint: string }[] = [
  { key: "lgs", label: "LGS", hint: "8. sınıf" },
  { key: "yks", label: "YKS", hint: "TYT · AYT" },
];

export function subjectsFor(track: ExamTrack | "all"): SubjectDef[] {
  return track === "all" ? SUBJECTS : SUBJECTS.filter((s) => s.exams.includes(track));
}

export function examLabel(track: ExamTrack): string {
  return track === "lgs" ? "LGS" : "YKS";
}

export const REASONS: { key: string; label: string }[] = [
  { key: "islem", label: "İşlem hatası" },
  { key: "dikkat", label: "Dikkatsizlik" },
  { key: "bilgi", label: "Bilgi eksiği" },
  { key: "sure", label: "Süre baskısı" },
  { key: "okuma", label: "Soruyu yanlış okudum" },
  { key: "kavram", label: "Kavram yanılgısı" },
];

export const DIFFICULTIES: { value: 1 | 2 | 3; label: string }[] = [
  { value: 1, label: "Kolay" },
  { value: 2, label: "Orta" },
  { value: 3, label: "Zor" },
];

export const STATUS_LABEL: Record<Status, string> = {
  yeni: "Yeni",
  tekrar: "Tekrarda",
  ogrenildi: "Öğrenildi",
};

export function subjectOf(key: string): SubjectDef {
  return SUBJECTS.find((s) => s.key === key) ?? SUBJECTS[0];
}

export function reasonOf(key: string): string {
  return REASONS.find((r) => r.key === key)?.label ?? key;
}

const DAY = 86_400_000;

export function dayKey(ts: number): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function fmtDate(ts: number): string {
  const now = Date.now();
  const diff = Math.floor((startOfDay(now) - startOfDay(ts)) / DAY);
  if (diff <= 0) return "bugün";
  if (diff === 1) return "dün";
  if (diff < 7) return `${diff} gün önce`;
  return new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "short" }).format(ts);
}

export function startOfDay(ts: number): number {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export function getNextReviewInterval(attempts: number, difficulty: 1 | 2 | 3 = 2): number {
  const table = [1, 3, 7, 14, 30];
  const base = table[Math.min(Math.max(0, attempts), table.length - 1)];
  const multiplier = difficulty === 1 ? 1.4 : difficulty === 3 ? 0.65 : 1.0;
  return Math.max(1, Math.round(base * multiplier));
}

export function nextIntervalDays(attempts: number, difficulty: 1 | 2 | 3 = 2): number {
  return getNextReviewInterval(attempts, difficulty);
}

export function isDue(q: WrongQuestion, now = Date.now()): boolean {
  if (q.status === "ogrenildi") return false;
  return !q.reviewAt || q.reviewAt <= now;
}

export function calcStreak(questions: WrongQuestion[]): number {
  const days = new Set<string>();
  for (const q of questions) {
    if (q.masteredAt) days.add(dayKey(q.masteredAt));
    for (const a of q.activity) days.add(dayKey(a));
  }
  if (days.size === 0) return 0;
  let cursor = startOfDay(Date.now());
  if (!days.has(dayKey(cursor))) cursor -= DAY;
  if (!days.has(dayKey(cursor))) return 0;
  let streak = 0;
  while (days.has(dayKey(cursor))) {
    streak += 1;
    cursor -= DAY;
  }
  return streak;
}
