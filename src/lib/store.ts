import { useEffect, useState, useCallback } from "react";
import { WrongQuestion, getNextReviewInterval, dayKey } from "../types";
import {
  getAllQuestionsWithImages,
  putQuestion,
  deleteQuestionRecord,
  clearAllDatabase,
  migrateFromLocalStorageIfNeeded,
} from "./db";

const DAY = 86_400_000;

export type NewQuestion = Omit<
  WrongQuestion,
  "id" | "createdAt" | "attempts" | "activity" | "status" | "masteredAt" | "reviewAt"
>;

export function useWrongStore() {
  const [questions, setQuestions] = useState<WrongQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [storageError, setStorageError] = useState<string | null>(null);

  // İlk yükleme ve gerekirse localStorage'dan migration
  const loadInitialData = useCallback(async () => {
    try {
      setLoading(true);
      await migrateFromLocalStorageIfNeeded();
      const list = await getAllQuestionsWithImages();
      setQuestions(list);
      setStorageError(null);
    } catch (err) {
      console.error("[Kırmızı Kalem] Veriler yüklenirken hata:", err);
      setStorageError("Veritabanı başlatılamadı veya veriler yüklenemedi.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  const addQuestion = async (data: NewQuestion): Promise<WrongQuestion> => {
    const q: WrongQuestion = {
      ...data,
      id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      status: "yeni",
      createdAt: Date.now(),
      attempts: 0,
      activity: [],
    };

    setQuestions((prev) => [q, ...prev]);

    try {
      await putQuestion(q);
      setStorageError(null);
    } catch (err) {
      console.error("[Kırmızı Kalem] Soru kaydedilirken IndexedDB hatası:", err);
      setStorageError("Veri kaydedilemedi. Cihaz depolama alanını kontrol edin ve tekrar deneyin.");
      throw err;
    }

    return q;
  };

  const updateQuestion = async (id: string, patch: Partial<WrongQuestion>) => {
    let updatedQuestion: WrongQuestion | undefined;

    setQuestions((prev) =>
      prev.map((q) => {
        if (q.id === id) {
          updatedQuestion = { ...q, ...patch };
          return updatedQuestion;
        }
        return q;
      })
    );

    if (updatedQuestion) {
      try {
        await putQuestion(updatedQuestion);
        setStorageError(null);
      } catch (err) {
        console.error("[Kırmızı Kalem] Soru güncellenirken IndexedDB hatası:", err);
        setStorageError("Veri kaydedilemedi. Cihaz depolama alanını kontrol edin ve tekrar deneyin.");
        throw err;
      }
    }
  };

  const removeQuestion = async (id: string): Promise<WrongQuestion | undefined> => {
    const removed = questions.find((q) => q.id === id);
    setQuestions((prev) => prev.filter((q) => q.id !== id));

    try {
      await deleteQuestionRecord(id);
      setStorageError(null);
    } catch (err) {
      console.error("[Kırmızı Kalem] Soru silinirken IndexedDB hatası:", err);
    }

    return removed;
  };

  const restoreQuestion = async (q: WrongQuestion) => {
    setQuestions((prev) => {
      if (prev.some((x) => x.id === q.id)) return prev;
      return [q, ...prev].sort((a, b) => b.createdAt - a.createdAt);
    });

    try {
      await putQuestion(q);
      setStorageError(null);
    } catch (err) {
      console.error("[Kırmızı Kalem] Soru geri yüklenirken IndexedDB hatası:", err);
    }
  };

  const masterQuestion = async (id: string) => {
    const now = Date.now();
    let updated: WrongQuestion | undefined;

    setQuestions((prev) =>
      prev.map((q) => {
        if (q.id === id) {
          updated = {
            ...q,
            status: "ogrenildi",
            masteredAt: now,
            reviewAt: undefined,
            activity: [...q.activity, now],
          };
          return updated;
        }
        return q;
      })
    );

    if (updated) {
      try {
        await putQuestion(updated);
      } catch (err) {
        console.error("[Kırmızı Kalem] Öğrenildi durumu kaydedilirken hata:", err);
      }
    }
  };

  const unmasterQuestion = async (id: string) => {
    let updated: WrongQuestion | undefined;

    setQuestions((prev) =>
      prev.map((q) => {
        if (q.id === id) {
          updated = {
            ...q,
            status: "tekrar",
            masteredAt: undefined,
            reviewAt: Date.now(),
          };
          return updated;
        }
        return q;
      })
    );

    if (updated) {
      try {
        await putQuestion(updated);
      } catch (err) {
        console.error("[Kırmızı Kalem] Tekrar durumu kaydedilirken hata:", err);
      }
    }
  };

  const retryQuestion = async (id: string) => {
    const now = Date.now();
    let updated: WrongQuestion | undefined;

    setQuestions((prev) =>
      prev.map((q) => {
        if (q.id !== id) return q;
        const attempts = q.attempts + 1;
        const intervalDays = getNextReviewInterval(attempts, q.difficulty ?? 2);
        updated = {
          ...q,
          status: "tekrar",
          attempts,
          reviewAt: now + intervalDays * DAY,
          activity: [...q.activity, now],
        };
        return updated;
      })
    );

    if (updated) {
      try {
        await putQuestion(updated);
      } catch (err) {
        console.error("[Kırmızı Kalem] Tekrar aralığı kaydedilirken hata:", err);
      }
    }
  };

  const clearAll = async () => {
    setQuestions([]);
    try {
      await clearAllDatabase();
      setStorageError(null);
    } catch (err) {
      console.error("[Kırmızı Kalem] Veritabanı temizlenirken hata:", err);
    }
  };

  const refreshFromDB = async () => {
    await loadInitialData();
  };

  return {
    questions,
    loading,
    storageError,
    addQuestion,
    updateQuestion,
    removeQuestion,
    restoreQuestion,
    masterQuestion,
    unmasterQuestion,
    retryQuestion,
    clearAll,
    refreshFromDB,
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
