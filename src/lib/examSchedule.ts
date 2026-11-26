/**
 * Kırmızı Kalem — Dinamik Sınav Takvimi ve Geri Sayım Sistemi (v1.2)
 *
 * Resmî Kaynaklar:
 * - LGS 2027: 13 Haziran 2027 (Millî Eğitim Bakanlığı)
 * - TYT 2027: 19 Haziran 2027 (ÖSYM)
 *
 * Kurallar:
 * 1. Türkiye saat dilimi (Europe/Istanbul) esas alınır.
 * 2. Takvim günü farkı hesaplanır (yaz saati / saat farkından etkilenmez).
 * 3. 26 Kasım 2026'da: LGS 199 gün, TYT 205 gün üretir.
 * 4. Sınav gününde "Bugün sınav günü" gösterilir.
 * 5. Tarih geçmişse negatif gün gösterilmez; listede sonraki yıl varsa ona geçer,
 *    yoksa sahte tahmin üretilmez, "Yeni sınav takvimi bekleniyor" gösterilir.
 */

import { useEffect, useState, useCallback } from "react";

export type ExamTrack = "lgs" | "yks";

export interface ExamScheduleItem {
  year: number;
  target: { year: number; month: number; day: number };
  dateFormatted: string; // örn. "13 Haziran 2027"
  source: string;
}

export interface ExamTrackConfig {
  key: ExamTrack;
  label: string; // "LGS" | "YKS"
  examName: string; // "LGS" | "TYT" (YKS seçildiğinde geri sayımın TYT oturumu için olduğunu belirtir)
  schedules: ExamScheduleItem[];
}

/** Resmî ve doğrulanmış sınav takvimi kayıtları */
export const EXAM_SCHEDULES: Record<ExamTrack, ExamTrackConfig> = {
  lgs: {
    key: "lgs",
    label: "LGS",
    examName: "LGS",
    schedules: [
      {
        year: 2027,
        target: { year: 2027, month: 6, day: 13 },
        dateFormatted: "13 Haziran 2027",
        source: "Millî Eğitim Bakanlığı",
      },
    ],
  },
  yks: {
    key: "yks",
    label: "YKS",
    examName: "TYT",
    schedules: [
      {
        year: 2027,
        target: { year: 2027, month: 6, day: 19 },
        dateFormatted: "19 Haziran 2027",
        source: "ÖSYM",
      },
    ],
  },
};

/**
 * Cihazın yerel saat dilimi ne olursa olsun Türkiye (Europe/Istanbul) takvim gününü döndürür.
 */
export function getIstanbulDateParts(date: Date = new Date()): { year: number; month: number; day: number } {
  try {
    const formatter = new Intl.DateTimeFormat("en-US", {
      timeZone: "Europe/Istanbul",
      year: "numeric",
      month: "numeric",
      day: "numeric",
    });
    const parts = formatter.formatToParts(date);
    let year = 0;
    let month = 0;
    let day = 0;
    for (const p of parts) {
      if (p.type === "year") year = parseInt(p.value, 10);
      if (p.type === "month") month = parseInt(p.value, 10);
      if (p.type === "day") day = parseInt(p.value, 10);
    }
    if (year && month && day) {
      return { year, month, day };
    }
  } catch {
    /* Fallback */
  }
  return {
    year: date.getFullYear(),
    month: date.getMonth() + 1,
    day: date.getDate(),
  };
}

/**
 * İki takvim günü arasındaki gün farkını hesaplar.
 * Saat farkından veya yaz/kış saati geçişlerinden etkilenmez.
 */
export function calendarDaysBetween(
  from: { year: number; month: number; day: number },
  to: { year: number; month: number; day: number }
): number {
  const utcFrom = Date.UTC(from.year, from.month - 1, from.day);
  const utcTo = Date.UTC(to.year, to.month - 1, to.day);
  return Math.round((utcTo - utcFrom) / 86_400_000);
}

export type CountdownState = "countdown" | "today" | "waiting";

export interface ExamCountdownInfo {
  track: ExamTrack;
  examName: string; // "LGS" veya "TYT"
  year?: number;
  title: string; // "LGS 2027", "TYT 2027" veya "LGS", "TYT"
  badgeText: string; // "199 gün", "Bugün sınav günü", "Takvim bekleniyor"
  detailText: string; // "Sınava 199 gün kaldı", "Bugün sınav günü", "Yeni sınav takvimi bekleniyor"
  dateFormatted: string; // "13 Haziran 2027" veya "Sınav tarihi henüz açıklanmadı"
  daysRemaining?: number;
  status: CountdownState;
}

/**
 * Belirli bir sınav türü için kalan gün ve takvim durumunu hesaplar.
 */
export function getExamCountdown(track: ExamTrack, now: Date = new Date()): ExamCountdownInfo {
  const config = EXAM_SCHEDULES[track];
  const today = getIstanbulDateParts(now);

  // Yıla göre sıralı resmî tarihler arasından bugünden sonraki veya bugünkü ilk sınavı bul
  for (const sched of config.schedules) {
    const diff = calendarDaysBetween(today, sched.target);

    if (diff > 0) {
      return {
        track,
        examName: config.examName,
        year: sched.year,
        title: `${config.examName} ${sched.year}`,
        badgeText: `${diff} gün`,
        detailText: `Sınava ${diff} gün kaldı`,
        dateFormatted: sched.dateFormatted,
        daysRemaining: diff,
        status: "countdown",
      };
    }

    if (diff === 0) {
      return {
        track,
        examName: config.examName,
        year: sched.year,
        title: `${config.examName} ${sched.year}`,
        badgeText: "Bugün sınav günü",
        detailText: "Bugün sınav günü",
        dateFormatted: sched.dateFormatted,
        daysRemaining: 0,
        status: "today",
      };
    }

    // diff < 0 ise bu sınav geçmiştir; döngü bir sonraki yıla bakar.
  }

  // Gelecekteki bir resmî sınav tarihi bulunamadıysa:
  // Sahte/tahminî gün üretilmez, negatif gün gösterilmez.
  return {
    track,
    examName: config.examName,
    title: config.examName,
    badgeText: "Takvim bekleniyor",
    detailText: "Yeni sınav takvimi bekleniyor",
    dateFormatted: "Sınav tarihi henüz açıklanmadı",
    status: "waiting",
  };
}

/**
 * Sayfa açıkken gün değişimini ve sekme odaklanmalarını takip eden React Hook
 */
export function useExamCountdowns(nowProvider?: () => Date) {
  const getNow = useCallback(() => (nowProvider ? nowProvider() : new Date()), [nowProvider]);

  const [countdowns, setCountdowns] = useState<{
    lgs: ExamCountdownInfo;
    yks: ExamCountdownInfo;
  }>(() => {
    const now = getNow();
    return {
      lgs: getExamCountdown("lgs", now),
      yks: getExamCountdown("yks", now),
    };
  });

  const refresh = useCallback(() => {
    const now = getNow();
    setCountdowns({
      lgs: getExamCountdown("lgs", now),
      yks: getExamCountdown("yks", now),
    });
  }, [getNow]);

  useEffect(() => {
    refresh();

    // Periyodik kontrol (her 30 saniyede bir gün değişimi kontrolü)
    const interval = setInterval(refresh, 30_000);

    // Sekmeye dönüldüğünde veya uygulama görünür olduğunda anında güncelle
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        refresh();
      }
    };
    const onFocus = () => refresh();

    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("focus", onFocus);

    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("focus", onFocus);
    };
  }, [refresh]);

  return countdowns;
}
