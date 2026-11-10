import { useEffect, useState, useCallback, useRef } from "react";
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

  // Soru bazında sıralı işlem kuyruğu ve hafıza haritası (eşzamanlı güncelleme yarışlarını ve bayat state'i önler)
  const questionQueues = useRef<Map<string, Promise<any>>>(new Map());
  const latestQuestionsRef = useRef<Map<string, WrongQuestion>>(new Map());

  // En güncel soru nesnesini getiren yardımcı (önce kuyruk hafızasına, yoksa state'e bakar)
  const getLatestQuestion = (id: string): WrongQuestion | undefined => {
    return latestQuestionsRef.current.get(id) || questions.find((q) => q.id === id);
  };

  // Bir soru üzerinde işlemleri sıraya sokarak çalıştıran mekanizma
  const runSequentially = <T>(
    id: string,
    transform: (current: WrongQuestion) => Promise<WrongQuestion> | WrongQuestion
  ): Promise<WrongQuestion | undefined> => {
    const prevPromise = questionQueues.current.get(id) || Promise.resolve();

    const currentPromise = prevPromise
      .catch(() => {}) // Önceki işlem hata verse bile sıradaki işlem zinciri kopmasın
      .then(async () => {
        const current = getLatestQuestion(id);
        if (!current) return undefined;

        const updated = await transform(current);

        // 1. Veritabanına yaz
        await putQuestion(updated);

        // 2. En güncel kaydı hafıza haritasına işle
        latestQuestionsRef.current.set(id, updated);

        // 3. React state'ini güncelle
        setQuestions((prev) => prev.map((q) => (q.id === id ? updated : q)));
        setStorageError(null);

        return updated;
      });

    // Kuyruğu güncelle; işlem bittiğinde kuyruk zinciri kendini temizlesin
    const cleanupPromise = currentPromise.finally(() => {
      if (questionQueues.current.get(id) === cleanupPromise) {
        questionQueues.current.delete(id);
      }
    });
    questionQueues.current.set(id, cleanupPromise);

    return currentPromise;
  };

  // İlk yükleme ve gerekirse localStorage'dan migration
  const loadInitialData = useCallback(async () => {
    try {
      setLoading(true);
      await migrateFromLocalStorageIfNeeded();
      const list = await getAllQuestionsWithImages();
      latestQuestionsRef.current.clear();
      for (const q of list) {
        latestQuestionsRef.current.set(q.id, q);
      }
      setQuestions(list);
      setStorageError(null);
    } catch (err) {
      console.error("[Kırmızı Kalem] Veriler yüklenirken hata:", err);
      // Migration hatası olsa bile IndexedDB'deki mevcut soruları yüklemeyi dene (B11 düzeltmesi)
      try {
        const fallbackList = await getAllQuestionsWithImages();
        latestQuestionsRef.current.clear();
        for (const q of fallbackList) {
          latestQuestionsRef.current.set(q.id, q);
        }
        setQuestions(fallbackList);
      } catch {
        setStorageError("Veritabanı başlatılamadı veya veriler yüklenemedi.");
      }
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

    try {
      // Önce veritabanına yaz, başarılı olursa state'e ekle (B10 hayalet kayıt engeli)
      await putQuestion(q);
      latestQuestionsRef.current.set(q.id, q);
      setQuestions((prev) => [q, ...prev]);
      setStorageError(null);
      return q;
    } catch (err) {
      console.error("[Kırmızı Kalem] Soru kaydedilirken IndexedDB hatası:", err);
      setStorageError("Veri kaydedilemedi. Cihaz depolama alanını kontrol edin ve tekrar deneyin.");
      throw err;
    }
  };

  const updateQuestion = async (id: string, patch: Partial<WrongQuestion>) => {
    try {
      await runSequentially(id, (current) => ({
        ...current,
        ...patch,
      }));
    } catch (err) {
      console.error("[Kırmızı Kalem] Soru güncellenirken IndexedDB hatası:", err);
      setStorageError("Veri kaydedilemedi. Cihaz depolama alanını kontrol edin ve tekrar deneyin.");
      throw err;
    }
  };

  const removeQuestion = async (id: string): Promise<WrongQuestion | undefined> => {
    const prevPromise = questionQueues.current.get(id) || Promise.resolve();

    const currentPromise = prevPromise
      .catch(() => {})
      .then(async () => {
        const removed = getLatestQuestion(id);
        if (!removed) return undefined;

        await deleteQuestionRecord(id);
        latestQuestionsRef.current.delete(id);
        setQuestions((prev) => prev.filter((q) => q.id !== id));
        setStorageError(null);
        return removed;
      });

    const cleanupPromise = currentPromise.finally(() => {
      if (questionQueues.current.get(id) === cleanupPromise) {
        questionQueues.current.delete(id);
      }
    });
    questionQueues.current.set(id, cleanupPromise);

    try {
      return await currentPromise;
    } catch (err) {
      console.error("[Kırmızı Kalem] Soru silinirken IndexedDB hatası:", err);
      setStorageError("Soru silinemedi. Lütfen tekrar deneyin.");
      return undefined;
    }
  };

  const restoreQuestion = async (q: WrongQuestion) => {
    try {
      await putQuestion(q);
      latestQuestionsRef.current.set(q.id, q);
      setQuestions((prev) => {
        if (prev.some((x) => x.id === q.id)) return prev;
        return [q, ...prev].sort((a, b) => b.createdAt - a.createdAt);
      });
      setStorageError(null);
    } catch (err) {
      console.error("[Kırmızı Kalem] Soru geri yüklenirken IndexedDB hatası:", err);
      setStorageError("Soru geri yüklenemedi.");
    }
  };

  const masterQuestion = async (id: string) => {
    try {
      await runSequentially(id, (current) => {
        const now = Date.now();
        return {
          ...current,
          status: "ogrenildi",
          masteredAt: now,
          reviewAt: undefined,
          activity: [...current.activity, now],
        };
      });
    } catch (err) {
      console.error("[Kırmızı Kalem] Öğrenildi durumu kaydedilirken hata:", err);
      setStorageError("Öğrenildi durumu kaydedilemedi.");
      throw err;
    }
  };

  const unmasterQuestion = async (id: string) => {
    try {
      await runSequentially(id, (current) => ({
        ...current,
        status: "tekrar",
        masteredAt: undefined,
        reviewAt: Date.now(),
      }));
    } catch (err) {
      console.error("[Kırmızı Kalem] Tekrar durumu kaydedilirken hata:", err);
      setStorageError("Tekrar durumu kaydedilemedi.");
      throw err;
    }
  };

  const retryQuestion = async (id: string) => {
    try {
      await runSequentially(id, (current) => {
        const now = Date.now();
        const attempts = current.attempts + 1;
        const intervalDays = getNextReviewInterval(attempts, current.difficulty ?? 2);
        return {
          ...current,
          status: "tekrar",
          attempts,
          reviewAt: now + intervalDays * DAY,
          activity: [...current.activity, now],
        };
      });
    } catch (err) {
      console.error("[Kırmızı Kalem] Tekrar aralığı kaydedilirken hata:", err);
      setStorageError("Tekrar kaydedilemedi.");
      throw err;
    }
  };

  const clearAll = async () => {
    try {
      await clearAllDatabase();
      latestQuestionsRef.current.clear();
      questionQueues.current.clear();
      setQuestions([]);
      setStorageError(null);
    } catch (err) {
      console.error("[Kırmızı Kalem] Veritabanı temizlenirken hata:", err);
      setStorageError("Veritabanı sıfırlanamadı.");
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
