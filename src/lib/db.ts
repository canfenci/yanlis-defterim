import { WrongQuestion } from "../types";
import { dataUrlToBlob, blobToDataUrl } from "./img";

const DB_NAME = "kirmizi-kalem-db";
const DB_VERSION = 1;
const STORE_QUESTIONS = "questions";
const STORE_IMAGES = "images";

const MIGRATION_FLAG_KEY = "kirmizi-kalem:migration:v1";
const LEGACY_STORAGE_KEY = "yanlis-defteri:v1";
export const LAST_BACKUP_KEY = "kirmizi-kalem:last-backup-date";

export interface StoredImage {
  id: string;
  questionId: string;
  blob: Blob;
  mimeType: string;
  createdAt: number;
}

export interface BackupData {
  schemaVersion: 1;
  app: "Kırmızı Kalem";
  exportedAt: string;
  questions: Array<WrongQuestion & { imageDataUrl?: string }>;
}

let dbInstance: IDBDatabase | null = null;

export function openDB(): Promise<IDBDatabase> {
  if (dbInstance) return Promise.resolve(dbInstance);

  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !window.indexedDB) {
      reject(new Error("IndexedDB bu tarayıcıda desteklenmiyor."));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;

      if (!db.objectStoreNames.contains(STORE_QUESTIONS)) {
        const qStore = db.createObjectStore(STORE_QUESTIONS, { keyPath: "id" });
        qStore.createIndex("createdAt", "createdAt", { unique: false });
        qStore.createIndex("status", "status", { unique: false });
        qStore.createIndex("exam", "exam", { unique: false });
        qStore.createIndex("subject", "subject", { unique: false });
        qStore.createIndex("reviewAt", "reviewAt", { unique: false });
      }

      if (!db.objectStoreNames.contains(STORE_IMAGES)) {
        const imgStore = db.createObjectStore(STORE_IMAGES, { keyPath: "id" });
        imgStore.createIndex("questionId", "questionId", { unique: false });
      }
    };

    request.onsuccess = () => {
      dbInstance = request.result;
      dbInstance.onclose = () => {
        dbInstance = null;
      };
      resolve(dbInstance);
    };

    request.onerror = () => {
      reject(request.error || new Error("IndexedDB açılamadı."));
    };
  });
}

/** Tarayıcıdan kalıcı depolama (persistent storage) izni ister */
export async function requestPersistentStorage(): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.storage && navigator.storage.persist) {
    try {
      return await navigator.storage.persist();
    } catch {
      return false;
    }
  }
  return false;
}

/** Soruya ait görseli IndexedDB'den çeker */
export async function getImageByQuestionId(questionId: string): Promise<StoredImage | undefined> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_IMAGES, "readonly");
    const store = tx.objectStore(STORE_IMAGES);
    const index = store.index("questionId");
    const req = index.get(questionId);

    req.onsuccess = () => resolve(req.result as StoredImage | undefined);
    req.onerror = () => reject(req.error || new Error("Görsel okunamadı"));
    tx.onerror = () => reject(tx.error || new Error("Transaction hatası"));
  });
}

/** Tüm soruları görselleriyle birlikte IndexedDB'den yükler */
export async function getAllQuestionsWithImages(): Promise<WrongQuestion[]> {
  const db = await openDB();

  const questions: WrongQuestion[] = await new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_QUESTIONS, "readonly");
    const store = tx.objectStore(STORE_QUESTIONS);
    const req = store.getAll();

    req.onsuccess = () => resolve((req.result || []) as WrongQuestion[]);
    req.onerror = () => reject(req.error || new Error("Sorular okunamadı"));
    tx.onerror = () => reject(tx.error || new Error("Transaction hatası"));
  });

  // Soruların görsellerini Blob -> dataURL olarak bağla
  const populated = await Promise.all(
    questions.map(async (q) => {
      if (q.image && q.image.startsWith("data:")) {
        return q; // Zaten dataURL formatında
      }
      try {
        const imgRecord = await getImageByQuestionId(q.id);
        if (imgRecord?.blob) {
          const dataUrl = await blobToDataUrl(imgRecord.blob);
          return { ...q, image: dataUrl };
        }
      } catch (err) {
        console.warn(`Soru ${q.id} görseli yüklenirken hata:`, err);
      }
      // Görsel bulunamadıysa kırık ref: yerine undefined ata
      return { ...q, image: undefined };
    })
  );

  return populated.sort((a, b) => b.createdAt - a.createdAt);
}

/**
 * Soru ve görselini tek bir atomik transaction içinde kaydeder/günceller.
 * Görsel değişmediyse mevcut Blob silinip yeniden yazılmaz (B2 düzeltmesi).
 * Görsel kaldırıldıysa Blob temizlenir (B4 düzeltmesi).
 * Transaction tamamlanması (tx.oncomplete) doğrulanır (B8 ve B9 düzeltmesi).
 */
export async function putQuestion(q: WrongQuestion): Promise<void> {
  const db = await openDB();

  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORE_QUESTIONS, STORE_IMAGES], "readwrite");
    const qStore = tx.objectStore(STORE_QUESTIONS);
    const imgStore = tx.objectStore(STORE_IMAGES);
    const imgIndex = imgStore.index("questionId");

    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error("Veritabanı yazma hatası"));
    tx.onabort = () => reject(tx.error || new Error("Veritabanı işlemi iptal edildi"));

    // 1. Durum: Yeni veya mevcut dataURL verilmiş
    if (q.image && q.image.startsWith("data:")) {
      let blob: Blob;
      let mimeType: string;
      try {
        const converted = dataUrlToBlob(q.image);
        blob = converted.blob;
        mimeType = converted.mimeType;
      } catch (err) {
        tx.abort();
        reject(new Error("Görsel verisi geçersiz, kaydedilemedi."));
        return;
      }

      // Mevcut görseli kontrol et — değişmediyse silip baştan yazma!
      const checkReq = imgIndex.get(q.id);
      checkReq.onsuccess = () => {
        const existing = checkReq.result as StoredImage | undefined;
        const isIdentical =
          existing &&
          existing.blob.size === blob.size &&
          existing.mimeType === mimeType;

        if (!isIdentical) {
          // Eski görselleri temizle
          const keysReq = imgIndex.getAllKeys(q.id);
          keysReq.onsuccess = () => {
            for (const key of keysReq.result) {
              imgStore.delete(key);
            }
            // Yeni görseli kaydet
            const imageId = `img-${q.id}-${Date.now()}`;
            const imgRecord: StoredImage = {
              id: imageId,
              questionId: q.id,
              blob,
              mimeType,
              createdAt: Date.now(),
            };
            imgStore.put(imgRecord);
          };
        }

        // Soru kaydını hazırla (soru store'unda ref sakla)
        const questionRecord: WrongQuestion = {
          ...q,
          image: `ref:${q.id}`,
        };
        qStore.put(questionRecord);
      };
      checkReq.onerror = () => {
        tx.abort();
      };
      return;
    }

    // 2. Durum: Görsel yok veya kaldırılmış
    if (!q.image) {
      // İlişkili tüm görselleri temizle
      const keysReq = imgIndex.getAllKeys(q.id);
      keysReq.onsuccess = () => {
        for (const key of keysReq.result) {
          imgStore.delete(key);
        }
        const questionRecord: WrongQuestion = {
          ...q,
          image: undefined,
        };
        qStore.put(questionRecord);
      };
      keysReq.onerror = () => {
        tx.abort();
      };
      return;
    }

    // 3. Durum: q.image zaten "ref:" formatında (değişmemiş)
    const questionRecord: WrongQuestion = {
      ...q,
      image: q.image,
    };
    qStore.put(questionRecord);
  });
}

/** Soru ve ilişkili görsellerini tek atomik transaction ile siler */
export async function deleteQuestionRecord(id: string): Promise<void> {
  const db = await openDB();

  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORE_QUESTIONS, STORE_IMAGES], "readwrite");
    const qStore = tx.objectStore(STORE_QUESTIONS);
    const imgStore = tx.objectStore(STORE_IMAGES);
    const imgIndex = imgStore.index("questionId");

    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error("Soru silinemedi"));
    tx.onabort = () => reject(tx.error || new Error("Silme işlemi iptal edildi"));

    qStore.delete(id);

    const keysReq = imgIndex.getAllKeys(id);
    keysReq.onsuccess = () => {
      for (const key of keysReq.result) {
        imgStore.delete(key);
      }
    };
  });
}

/** Tüm veritabanını atomik olarak temizler */
export async function clearAllDatabase(): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORE_QUESTIONS, STORE_IMAGES], "readwrite");
    tx.objectStore(STORE_QUESTIONS).clear();
    tx.objectStore(STORE_IMAGES).clear();

    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error("Veritabanı sıfırlanamadı"));
    tx.onabort = () => reject(tx.error || new Error("Sıfırlama işlemi iptal edildi"));
  });
}

/** Eski localStorage verilerini IndexedDB'ye idempotent şekilde taşır */
export async function migrateFromLocalStorageIfNeeded(): Promise<{
  migrated: boolean;
  count: number;
}> {
  if (typeof window === "undefined") return { migrated: false, count: 0 };

  const isMigrated = localStorage.getItem(MIGRATION_FLAG_KEY) === "done";
  const rawLegacy = localStorage.getItem(LEGACY_STORAGE_KEY);

  if (!rawLegacy) {
    if (!isMigrated) {
      localStorage.setItem(MIGRATION_FLAG_KEY, "done");
    }
    return { migrated: false, count: 0 };
  }

  if (isMigrated) {
    return { migrated: false, count: 0 };
  }

  try {
    const parsed = JSON.parse(rawLegacy);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      localStorage.setItem(MIGRATION_FLAG_KEY, "done");
      return { migrated: false, count: 0 };
    }

    console.info(`[Kırmızı Kalem] localStorage'dan ${parsed.length} soru IndexedDB'ye aktarılıyor...`);

    let successCount = 0;
    for (const item of parsed) {
      const q: WrongQuestion = {
        ...item,
        exam: item.exam ?? "yks",
        status: item.status ?? "yeni",
        attempts: item.attempts ?? 0,
        activity: Array.isArray(item.activity) ? item.activity : [],
      };

      await putQuestion(q);
      successCount++;
    }

    localStorage.setItem(MIGRATION_FLAG_KEY, "done");
    console.info(`[Kırmızı Kalem] Migration başarıyla tamamlandı: ${successCount} soru aktarıldı.`);
    return { migrated: true, count: successCount };
  } catch (err) {
    console.error("[Kırmızı Kalem] localStorage migration hatası:", err);
    throw err;
  }
}

/** Tüm veriyi taşınabilir JSON yedeği olarak dışa aktarır */
export async function createBackupData(): Promise<BackupData> {
  const questions = await getAllQuestionsWithImages();

  const backup: BackupData = {
    schemaVersion: 1,
    app: "Kırmızı Kalem",
    exportedAt: new Date().toISOString(),
    questions: questions.map((q) => {
      // ref: sızıntısını önle, sadece geçerli dataUrl varsa koy
      const validImage = q.image && q.image.startsWith("data:") ? q.image : undefined;
      return {
        ...q,
        image: validImage,
        imageDataUrl: validImage,
      };
    }),
  };

  try {
    const nowFmt = new Intl.DateTimeFormat("tr-TR", {
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date());
    localStorage.setItem(LAST_BACKUP_KEY, nowFmt);
  } catch {
    /* sessizce geç */
  }

  return backup;
}

/**
 * JSON yedeğini doğrular ve güvenli şekilde IndexedDB'ye yükler.
 * - Bozuk JSON veya eksik yapıda hiçbir işlem yapmaz (B5 düzeltmesi).
 * - "merge" modunda yerelde mevcut soru varsa KORUNUR (ezilmez) (B6 düzeltmesi).
 * - "replace" modunda doğrulama geçmeden silme yapılmaz, atomik transaction kullanılır.
 */
export async function restoreBackupData(
  jsonText: string,
  mode: "merge" | "replace"
): Promise<{ count: number; skipped: number }> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    throw new Error("Geçersiz JSON dosyası. Lütfen geçerli bir Kırmızı Kalem yedek dosyası seçin.");
  }

  if (!parsed || typeof parsed !== "object") {
    throw new Error("Yedek dosyası formatı geçersiz.");
  }

  const backup = parsed as Partial<BackupData>;
  if (!Array.isArray(backup.questions)) {
    throw new Error("Yedek dosyasında soru listesi ('questions') bulunamadı.");
  }

  // 1. Aşama: Tam Doğrulama ve Ön Hazırlık (Transaction başlatılmadan önce)
  interface PreparedItem {
    question: WrongQuestion;
    imageRecord?: StoredImage;
  }

  const preparedItems: PreparedItem[] = [];

  for (let i = 0; i < backup.questions.length; i++) {
    const item = backup.questions[i];
    if (!item || typeof item !== "object") {
      throw new Error(`Yedek dosyasındaki ${i + 1}. kayıt geçersiz bir nesne.`);
    }

    if (!item.id || typeof item.id !== "string") {
      throw new Error(`Yedek dosyasındaki ${i + 1}. kaydın ID alanı eksik veya geçersiz.`);
    }

    if (!item.subject || typeof item.subject !== "string") {
      throw new Error(`Yedek dosyasındaki ${i + 1}. kaydın ders ('subject') bilgisi eksik.`);
    }

    // Görsel doğrulaması — ref: sızıntısını temizle, geçerli dataURL ise önceden Blob hazırla
    const rawImg = item.imageDataUrl || item.image;
    let cleanImg: string | undefined = undefined;
    let imageRecord: StoredImage | undefined = undefined;

    if (typeof rawImg === "string" && rawImg.startsWith("data:")) {
      try {
        const { blob, mimeType } = dataUrlToBlob(rawImg);
        const imageId = `img-${item.id}-${Date.now()}-${i}`;
        imageRecord = {
          id: imageId,
          questionId: item.id,
          blob,
          mimeType,
          createdAt: Date.now(),
        };
        cleanImg = `ref:${item.id}`;
      } catch {
        cleanImg = undefined;
      }
    }

    const q: WrongQuestion = {
      id: item.id,
      exam: item.exam === "lgs" || item.exam === "yks" ? item.exam : "yks",
      text: typeof item.text === "string" ? item.text : "",
      image: cleanImg,
      subject: item.subject,
      topic: typeof item.topic === "string" ? item.topic : "",
      source: typeof item.source === "string" ? item.source : "",
      reason: typeof item.reason === "string" ? item.reason : "dikkat",
      difficulty: item.difficulty === 1 || item.difficulty === 3 ? item.difficulty : 2,
      note: typeof item.note === "string" ? item.note : "",
      status: item.status === "ogrenildi" || item.status === "tekrar" ? item.status : "yeni",
      createdAt: typeof item.createdAt === "number" ? item.createdAt : Date.now(),
      reviewAt: typeof item.reviewAt === "number" ? item.reviewAt : undefined,
      attempts: typeof item.attempts === "number" ? item.attempts : 0,
      masteredAt: typeof item.masteredAt === "number" ? item.masteredAt : undefined,
      activity: Array.isArray(item.activity)
        ? item.activity.filter((a): a is number => typeof a === "number")
        : [],
    };

    preparedItems.push({ question: q, imageRecord });
  }

  // 2. Aşama: Atomik Yükleme (Replace veya Merge)
  const db = await openDB();

  if (mode === "replace") {
    // TEK BİR ATOMİK TRANSACTION: clear ve put işlemleri birlikte yürütülür.
    // Herhangi bir hata durumunda tüm transaction abort olur, eski veriler korunur!
    return new Promise((resolve, reject) => {
      const tx = db.transaction([STORE_QUESTIONS, STORE_IMAGES], "readwrite");
      const qStore = tx.objectStore(STORE_QUESTIONS);
      const imgStore = tx.objectStore(STORE_IMAGES);

      tx.oncomplete = () => resolve({ count: preparedItems.length, skipped: 0 });
      tx.onerror = () => reject(tx.error || new Error("Geri yükleme işlemi başarısız oldu."));
      tx.onabort = () => reject(tx.error || new Error("Geri yükleme işlemi iptal edildi."));

      qStore.clear();
      imgStore.clear();

      for (const item of preparedItems) {
        qStore.put(item.question);
        if (item.imageRecord) {
          imgStore.put(item.imageRecord);
        }
      }
    });
  }

  // "merge" modu: Yerelde olan mevcut sorular KORUNUR (ezilmez!)
  const currentList = await getAllQuestionsWithImages();
  const existingIdSet = new Set(currentList.map((q) => q.id));

  const toInsert = preparedItems.filter((item) => !existingIdSet.has(item.question.id));
  const skipped = preparedItems.length - toInsert.length;

  if (toInsert.length === 0) {
    return { count: 0, skipped };
  }

  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORE_QUESTIONS, STORE_IMAGES], "readwrite");
    const qStore = tx.objectStore(STORE_QUESTIONS);
    const imgStore = tx.objectStore(STORE_IMAGES);

    tx.oncomplete = () => resolve({ count: toInsert.length, skipped });
    tx.onerror = () => reject(tx.error || new Error("Birleştirme işlemi başarısız oldu."));
    tx.onabort = () => reject(tx.error || new Error("Birleştirme işlemi iptal edildi."));

    for (const item of toInsert) {
      qStore.put(item.question);
      if (item.imageRecord) {
        imgStore.put(item.imageRecord);
      }
    }
  });
}
