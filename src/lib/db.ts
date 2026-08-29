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

/** Soruya ait görseli IndexedDB'den çeker */
export async function getImageByQuestionId(questionId: string): Promise<StoredImage | undefined> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_IMAGES, "readonly");
    const store = tx.objectStore(STORE_IMAGES);
    const index = store.index("questionId");
    const req = index.get(questionId);

    req.onsuccess = () => resolve(req.result as StoredImage | undefined);
    req.onerror = () => reject(req.error);
  });
}

/** Soruya ait görseli kaydeder */
export async function saveImageForQuestion(
  questionId: string,
  blob: Blob,
  mimeType = "image/jpeg"
): Promise<string> {
  const db = await openDB();
  // Önce soruya ait eski görsel varsa temizle
  await deleteImagesByQuestionId(questionId);

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_IMAGES, "readwrite");
    const store = tx.objectStore(STORE_IMAGES);
    const imageId = `img-${questionId}-${Date.now()}`;
    const record: StoredImage = {
      id: imageId,
      questionId,
      blob,
      mimeType,
      createdAt: Date.now(),
    };

    const req = store.put(record);
    req.onsuccess = () => resolve(imageId);
    req.onerror = () => reject(req.error);
  });
}

/** Soruya ait görselleri siler */
export async function deleteImagesByQuestionId(questionId: string): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_IMAGES, "readwrite");
    const store = tx.objectStore(STORE_IMAGES);
    const index = store.index("questionId");
    const req = index.getAllKeys(questionId);

    req.onsuccess = () => {
      const keys = req.result;
      for (const key of keys) {
        store.delete(key);
      }
      resolve();
    };
    req.onerror = () => reject(req.error);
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
    req.onerror = () => reject(req.error);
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
      return q;
    })
  );

  return populated.sort((a, b) => b.createdAt - a.createdAt);
}

/** Soru ve varsa görselini kaydeder */
export async function putQuestion(q: WrongQuestion): Promise<void> {
  const db = await openDB();

  let hasImage = false;
  if (q.image && q.image.startsWith("data:")) {
    hasImage = true;
    try {
      const { blob, mimeType } = dataUrlToBlob(q.image);
      await saveImageForQuestion(q.id, blob, mimeType);
    } catch (err) {
      console.warn("Görsel Blob'a çevrilirken hata, görsel metadata içine yazılamayabilir:", err);
    }
  }

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_QUESTIONS, "readwrite");
    const store = tx.objectStore(STORE_QUESTIONS);

    // IndexedDB question store'unda devasa base64 yerine hafif referans tutuyoruz
    const questionRecord: WrongQuestion = {
      ...q,
      image: hasImage ? `ref:${q.id}` : q.image ? q.image : undefined,
    };

    const req = store.put(questionRecord);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

/** Soru ve ilişkili görsellerini siler */
export async function deleteQuestionRecord(id: string): Promise<void> {
  const db = await openDB();
  await deleteImagesByQuestionId(id);

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_QUESTIONS, "readwrite");
    const store = tx.objectStore(STORE_QUESTIONS);
    const req = store.delete(id);

    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

/** Tüm veriyi sıfırlar */
export async function clearAllDatabase(): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORE_QUESTIONS, STORE_IMAGES], "readwrite");
    tx.objectStore(STORE_QUESTIONS).clear();
    tx.objectStore(STORE_IMAGES).clear();

    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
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
    questions: questions.map((q) => ({
      ...q,
      imageDataUrl: q.image,
    })),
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

/** JSON dosyasını doğrular ve IndexedDB'ye yükler */
export async function restoreBackupData(
  jsonText: string,
  mode: "merge" | "replace"
): Promise<{ count: number }> {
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
    throw new Error("Yedek dosyasında soru listesi bulunamadı.");
  }

  if (mode === "replace") {
    await clearAllDatabase();
  }

  let count = 0;
  for (const item of backup.questions) {
    if (!item.id || !item.subject) continue;

    const q: WrongQuestion = {
      id: item.id,
      exam: item.exam ?? "yks",
      text: item.text ?? "",
      image: item.imageDataUrl || item.image || undefined,
      subject: item.subject,
      topic: item.topic ?? "",
      source: item.source ?? "",
      reason: item.reason ?? "dikkat",
      difficulty: item.difficulty ?? 2,
      note: item.note ?? "",
      status: item.status ?? "yeni",
      createdAt: item.createdAt ?? Date.now(),
      reviewAt: item.reviewAt,
      attempts: item.attempts ?? 0,
      masteredAt: item.masteredAt,
      activity: Array.isArray(item.activity) ? item.activity : [],
    };

    await putQuestion(q);
    count++;
  }

  return { count };
}
