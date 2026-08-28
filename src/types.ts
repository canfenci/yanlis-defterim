export type Status = "yeni" | "tekrar" | "ogrenildi";

export interface WrongQuestion {
  id: string;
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
}

export const SUBJECTS: SubjectDef[] = [
  { key: "mat", label: "Matematik", color: "#2e5be3" },
  { key: "fiz", label: "Fizik", color: "#0e8a7d" },
  { key: "kim", label: "Kimya", color: "#dd7f06" },
  { key: "biy", label: "Biyoloji", color: "#3b9a46" },
  { key: "tur", label: "Türkçe", color: "#d2407a" },
  { key: "tar", label: "Tarih", color: "#a66400" },
  { key: "cog", label: "Coğrafya", color: "#2e9bb5" },
  { key: "ing", label: "İngilizce", color: "#6741d9" },
  { key: "fel", label: "Felsefe", color: "#862e9c" },
];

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

export function nextIntervalDays(attempts: number): number {
  const table = [1, 3, 7, 14, 30];
  return table[Math.min(attempts, table.length - 1)];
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
