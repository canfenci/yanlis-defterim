import { useEffect, useState } from "react";
import { WrongQuestion, nextIntervalDays, dayKey } from "../types";

const KEY = "yanlis-defteri:v1";
const DAY = 86_400_000;

const IMG_INTEGRAL =
  "https://image.qwenlm.ai/generated-images/53834d3d-a1a6-4ce6-b027-3f86f68fa489/_result.png";
const IMG_GEO =
  "https://image.qwenlm.ai/generated-images/5334d256-04b3-4131-aff8-84e1063d8742/_result.png";

function at(daysAgo: number, hour = 17): number {
  const d = new Date(Date.now() - daysAgo * DAY);
  d.setHours(hour, Math.floor(Math.random() * 50) + 5, 0, 0);
  return d.getTime();
}

let seedCounter = 0;
function seedId(): string {
  seedCounter += 1;
  return `seed-${seedCounter}`;
}

function seed(): WrongQuestion[] {
  const now = Date.now();
  const base = {
    exam: "yks" as const,
    attempts: 0,
    activity: [] as number[],
  };
  return [
    {
      ...base,
      id: seedId(),
      subject: "mat",
      topic: "İntegral",
      source: "AYT Deneme 6",
      text: "",
      image: IMG_INTEGRAL,
      reason: "islem",
      difficulty: 2,
      note:
        "Kısmi integrasyon: u = x, dv = eˣdx seçilecek. Sonuç x·eˣ − eˣ + C. Sınır değerlerini yerine koyarken işaret hatası yaptım, negatifleri kontrol et.",
      status: "tekrar",
      createdAt: at(1, 18),
      reviewAt: now - 2 * 3600_000,
      attempts: 1,
      activity: [at(1, 20)],
    },
    {
      ...base,
      id: seedId(),
      subject: "mat",
      topic: "Parabol",
      source: "TYT Deneme 4",
      text: "f(x) = x² + (m − 4)x + 5 parabolünün tepe noktası y ekseni üzerinde olduğuna göre m kaçtır?",
      reason: "islem",
      difficulty: 1,
      note: "Tepe noktasının apsisi −b/2a = 0 olmalı. Buradan m − 4 = 0 → m = 4. Formülü yazmadan kafadan işlem yapma!",
      status: "yeni",
      createdAt: at(0, 9),
    },
    {
      ...base,
      id: seedId(),
      subject: "mat",
      topic: "Logaritma",
      source: "Soru Bankası s.112",
      text: "log₂x + log₂(x − 6) = 4 denkleminin çözüm kümesini bulunuz.",
      reason: "bilgi",
      difficulty: 2,
      note: "log₂[x(x − 6)] = 4 → x² − 6x − 16 = 0 → x = 8 veya x = −2. Tanım gereği x > 6 olmalı, ÇK = {8}. Kök kontrolü şart.",
      status: "yeni",
      createdAt: at(2, 14),
    },
    {
      ...base,
      id: seedId(),
      subject: "fiz",
      topic: "Kaldırma Kuvveti",
      source: "TYT Deneme 2",
      text: "Suda yüzen bir cismin hacminin 3/5'i batıyorsa cismin özkütlesi kaç g/cm³'tür?",
      reason: "kavram",
      difficulty: 1,
      note: "Yüzen cisimde batan oran = d(cisim) / d(sıvı). Yani d = 3/5 · 1 = 0,6 g/cm³. Orantıyı ezberle: V(batan)/V(toplam).",
      status: "ogrenildi",
      createdAt: at(6, 16),
      masteredAt: at(3, 19),
      attempts: 2,
      activity: [at(5, 18), at(3, 19)],
    },
    {
      ...base,
      id: seedId(),
      subject: "fiz",
      topic: "Optik — Tümsek Ayna",
      source: "Konu tekrar testi",
      text: "Tümsek aynada cisim nerede olursa olsun oluşan görüntünün özellikleri nelerdir?",
      reason: "bilgi",
      difficulty: 1,
      note: "Daima sanal, düz ve cisimden küçüktür. Araç aynaları örneği: 'objects in mirror are closer than they appear'.",
      status: "yeni",
      createdAt: at(3, 11),
    },
    {
      ...base,
      id: seedId(),
      subject: "kim",
      topic: "Mol Kavramı",
      source: "Kimya fasikül 3",
      text: "0,2 mol X₂O₃ bileşiği 30,4 gram olduğuna göre X'in mol kütlesi kaçtır? (O: 16)",
      reason: "islem",
      difficulty: 2,
      note: "M(X₂O₃) = 30,4 / 0,2 = 152 g/mol. 2X + 3·16 = 152 → 2X = 104 → X = 52 g/mol. Ondalık bölmeyi elde yaz.",
      status: "tekrar",
      createdAt: at(4, 15),
      reviewAt: now + 2 * DAY,
      attempts: 1,
      activity: [at(2, 20)],
    },
    {
      ...base,
      id: seedId(),
      subject: "biy",
      topic: "Osmoz",
      source: "Biyoloji deneme 5",
      text: "Hipertonik ortama konulan bir alyuvar hücresinin su kaybederek büzülmesine ne ad verilir?",
      reason: "kavram",
      difficulty: 1,
      note: "Plazmoliz. Hemoliz tam tersi: hipotonik ortamda şişip patlama. Yön oku çiz: su çok olandan az olana.",
      status: "ogrenildi",
      createdAt: at(8, 13),
      masteredAt: at(5, 21),
      attempts: 1,
      activity: [at(5, 21)],
    },
    {
      ...base,
      id: seedId(),
      subject: "tur",
      topic: "Paragraf — Ana Düşünce",
      source: "TYT Türkçe deneme 7",
      text: "Paragrafta 'asıl anlatılmak istenen' sorusunda iki şık arasında kaldım; ayrıntı cümlesini ana düşünce sandım.",
      reason: "okuma",
      difficulty: 2,
      note: "Çeldirici şık genellikle paragraftaki BİR ayrıntıyı geneller. Soru kökündeki 'asıl / en kapsamlı' vurgusuna dön, örnek cümlelerini ele.",
      status: "tekrar",
      createdAt: at(1, 21),
      reviewAt: now - DAY,
      attempts: 1,
      activity: [at(1, 22)],
    },
    {
      ...base,
      id: seedId(),
      subject: "tur",
      topic: "Yazım Kuralları",
      source: "Dil bilgisi testi 2",
      text: "'Herkez' yazımı doğru mu? 'birşey' bitişik mi yazılır?",
      reason: "dikkat",
      difficulty: 1,
      note: "'Herkes' (z yok!) ve 'bir şey' ayrı yazılır. 'Hiçbir şey' de ayrı. Sesli okuyunca 'her-kes' iki hece grubu.",
      status: "yeni",
      createdAt: at(5, 10),
    },
    {
      ...base,
      id: seedId(),
      subject: "tar",
      topic: "Kurtuluş Savaşı Hazırlık",
      source: "Tarih konu tarama",
      text: "Amasya Genelgesi'nin Kurtuluş Savaşı içindeki önemi nedir?",
      reason: "bilgi",
      difficulty: 2,
      note: "Gerekçe, amaç ve yöntem ilk kez belirtilir → ihtilal bildirgesi niteliği. 'Vatanın bütünlüğü, milletin bağımsızlığı tehlikededir.'",
      status: "yeni",
      createdAt: at(7, 12),
    },
    {
      ...base,
      id: seedId(),
      subject: "mat",
      topic: "Benzerlik",
      source: "Geometri soru bankası",
      text: "",
      image: IMG_GEO,
      reason: "dikkat",
      difficulty: 3,
      note: "Benzerlik oranını ters kurdum: küçük/büyük = 2/3. x = 6 · 3/2 = 9 olacakken 8 yazmışım. Orantıyı ok yönüyle çiz.",
      status: "ogrenildi",
      createdAt: at(9, 17),
      masteredAt: at(4, 18),
      attempts: 3,
      activity: [at(7, 19), at(5, 19), at(4, 18)],
    },
    /* ---------- LGS örnekleri ---------- */
    {
      ...base,
      id: seedId(),
      exam: "lgs",
      subject: "fen",
      topic: "Elektrik Devreleri",
      source: "LGS Deneme 3",
      text: "Özdeş iki ampulün seri bağlandığı devrede ampullerden biri soketinden çıkarılırsa diğer ampulün parlaklığı nasıl değişir?",
      reason: "kavram",
      difficulty: 2,
      note: "Seri devrede bir ampul çıkınca devre AÇILIR — diğer ampul de söner, parlaklık sıfır olur. 'Parlaklık artar' tuzağı paralel devre içindir!",
      status: "tekrar",
      createdAt: at(2, 10),
      reviewAt: now - 3 * 3600_000,
      attempts: 1,
      activity: [at(1, 19)],
    },
    {
      ...base,
      id: seedId(),
      exam: "lgs",
      subject: "fen",
      topic: "Işığın Kırılması",
      source: "Fen konu tarama",
      text: "Su dolu bardağa konan kalem neden kırık görünür? Ortam değişiminde ışığın hızı ve doğrultusu nasıl değişir?",
      reason: "bilgi",
      difficulty: 1,
      note: "Işık çok yoğun → az yoğun ortama geçerken normale yaklaşır, az yoğundan çok yoğuna geçerken normalden uzaklaşır. Hız artar. Şekil çiz: gelen ışın, normal, kırılan ışın.",
      status: "ogrenildi",
      createdAt: at(6, 14),
      masteredAt: at(2, 20),
      attempts: 1,
      activity: [at(2, 20)],
    },
    {
      ...base,
      id: seedId(),
      exam: "lgs",
      subject: "ink",
      topic: "Kurtuluş Savaşı — Tekâlif-i Milliye",
      source: "İnkılap fasikül 2",
      text: "Tekâlif-i Milliye emirlerinin amaçları nelerdir? Hangi savaştan önce yayımlanmıştır?",
      reason: "bilgi",
      difficulty: 2,
      note: "Sakarya Meydan Muharebesi öncesi ordunun ihtiyaçlarını halktan karşılamak için (Ağustos 1921). 'Millî dayanışma + topyekûn savaş' anahtar kavramları.",
      status: "yeni",
      createdAt: at(3, 15),
    },
    {
      ...base,
      id: seedId(),
      exam: "lgs",
      subject: "tur",
      topic: "Sözel Mantık",
      source: "LGS Türkçe deneme 5",
      text: "Tablo sorusunda Ayşe, Burak ve Cem'in oturduğu sıralar veriliyor; 'Burak pencere kenarında değildir' koşulunu gözden kaçırdım.",
      reason: "okuma",
      difficulty: 3,
      note: "Olumsuz koşulları ('değildir', 'olamaz') daire içine al, her adımı tabloya işlemeden eleme yapma. En çok çeldirici bu soru tipinde çıkıyor.",
      status: "tekrar",
      createdAt: at(1, 16),
      reviewAt: now + 4 * DAY,
      attempts: 1,
      activity: [at(0, 8)],
    },
    {
      ...base,
      id: seedId(),
      exam: "lgs",
      subject: "mat",
      topic: "Olasılık",
      source: "LGS Deneme 2",
      text: "Bir torbada 4 mavi, 6 kırmızı top var. Geri atılmadan ardışık iki top çekildiğinde ikisinin de mavi olma olasılığı kaçtır?",
      reason: "islem",
      difficulty: 2,
      note: "P = (4/10) · (3/9) = 12/90 = 2/15. İkinci çekişte pay ve payda 1 azalır — geri atılmadığını oku!",
      status: "yeni",
      createdAt: at(0, 11),
    },
    {
      ...base,
      id: seedId(),
      exam: "lgs",
      subject: "din",
      topic: "Zekât ve Sadaka",
      source: "Din kültürü deneme 1",
      text: "Zekât ile sadakayı miktar, zaman ve verilecek kişiler bakımından karşılaştırınız.",
      reason: "dikkat",
      difficulty: 1,
      note: "Zekât: farz, nisap şartı var, belirli oran (%2,5), yılda bir. Sadaka: gönüllü, miktar/zaman serbest, herkese verilebilir. Tablo olarak ezberle.",
      status: "ogrenildi",
      createdAt: at(7, 13),
      masteredAt: at(4, 17),
      attempts: 1,
      activity: [at(4, 17)],
    },
    {
      ...base,
      id: seedId(),
      exam: "lgs",
      subject: "ing",
      topic: "Comparatives",
      source: "İngilizce ünite testi 4",
      text: "Fill in: 'This test is ___ than the previous one.' (easy) — 'more easier' yazdım, yanlış.",
      reason: "bilgi",
      difficulty: 1,
      note: "Kısa sıfatlarda '-er' yeter: easier. 'more + -er' ikili karşılaştırma hatası. Uzun sıfatlarda more difficult gibi 'more' kullanılır.",
      status: "yeni",
      createdAt: at(4, 9),
    },
  ];
}

function load(): WrongQuestion[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as WrongQuestion[];
      if (Array.isArray(parsed)) {
        // Eski sürümden gelen kayıtlara sınav alanı ekle
        return parsed.map((q) => ({ ...q, exam: q.exam ?? "yks" }));
      }
    }
  } catch {
    /* bozuk veri — tohumla */
  }
  return seed();
}

function save(list: WrongQuestion[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    /* kota dolu — sessizce geç, UI toast gösterir */
  }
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
