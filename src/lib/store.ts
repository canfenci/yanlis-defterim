import { useEffect, useState } from "react";
import { WrongQuestion, nextIntervalDays, dayKey } from "../types";

const KEY = "yanlis-defteri:v1";
const DAY = 86_400_000;

function load(): WrongQuestion[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as WrongQuestion[];
      if (Array.isArray(parsed)) {
        // Eski sürümden gelen kayıtlara varsayılan sınav alanı ekle
        return parsed.map((q) => ({ ...q, exam: q.exam ?? "yks" }));
      }
    }
  } catch {
    /* bozuk veri */
  }
  return [];
}

export type NewQuestion = Omit<
  WrongQuestion,
  "id" | "createdAt" | "attempts" | "activity" | "status" | "masteredAt" | "reviewAt"
>;

export function useWrongStore() {
  const [questions, setQuestions] = useState<WrongQuestion[]>(() => load());
  const [storageFull, setStorageFull] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(questions));
    } catch {
      setStorageFull(true);
    }
  }, [questions]);

  const addQuestion = (data: NewQuestion): WrongQuestion => {
    const q: WrongQuestion = {
      ...data,
      id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      status: "yeni",
      createdAt: Date.now(),
      attempts: 0,
      activity: [],
    };
    setQuestions((prev) => [q, ...prev]);
    return q;
  };

  const updateQuestion = (id: string, patch: Partial<WrongQuestion>) => {
    setQuestions((prev) => prev.map((q) => (q.id === id ? { ...q, ...patch } : q)));
  };

  const removeQuestion = (id: string): WrongQuestion | undefined => {
    const removed = questions.find((q) => q.id === id);
    setQuestions((prev) => prev.filter((q) => q.id !== id));
    return removed;
  };

  const restoreQuestion = (q: WrongQuestion) => {
    setQuestions((prev) => {
      if (prev.some((x) => x.id === q.id)) return prev;
      return [q, ...prev].sort((a, b) => b.createdAt - a.createdAt);
    });
  };

  const masterQuestion = (id: string) => {
    const now = Date.now();
    setQuestions((prev) =>
      prev.map((q) =>
        q.id === id
          ? { ...q, status: "ogrenildi", masteredAt: now, reviewAt: undefined, activity: [...q.activity, now] }
          : q
      )
    );
  };

  const unmasterQuestion = (id: string) => {
    setQuestions((prev) =>
      prev.map((q) =>
        q.id === id ? { ...q, status: "tekrar", masteredAt: undefined, reviewAt: Date.now() } : q
      )
    );
  };

  const retryQuestion = (id: string) => {
    const now = Date.now();
    setQuestions((prev) =>
      prev.map((q) => {
        if (q.id !== id) return q;
        const attempts = q.attempts + 1;
        return {
          ...q,
          status: "tekrar",
          attempts,
          reviewAt: now + nextIntervalDays(attempts) * DAY,
          activity: [...q.activity, now],
        };
      })
    );
  };

  const clearAll = () => setQuestions([]);

  return {
    questions,
    storageFull,
    addQuestion,
    updateQuestion,
    removeQuestion,
    restoreQuestion,
    masterQuestion,
    unmasterQuestion,
    retryQuestion,
    clearAll,
  };
}

export type Store = ReturnType<typeof useWrongStore>;

export function activeDates(questions: WrongQuestion[]): Set<string> {
  const s = new Set<string>();
  for (const q of questions) {
    s.add(dayKey(q.createdAt));
    if (q.masteredAt) s.add(dayKey(q.masteredAt));
    for (const a of q.activity) s.add(dayKey(a));
  }
  return s;
}
