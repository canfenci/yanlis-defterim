import React, { useEffect, useRef, useState } from "react";
import { Modal, useToast } from "./ui";
import { Store } from "../lib/store";
import { createBackupData, restoreBackupData, LAST_BACKUP_KEY } from "../lib/db";
import { IconDownload, IconX, IconCheck, LogoMark, IconBookOpen } from "./icons";

interface Props {
  open: boolean;
  onClose: () => void;
  store: Store;
}

export default function BackupModal({ open, onClose, store }: Props) {
  const toast = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [lastBackup, setLastBackup] = useState<string | null>(null);
  const [busyExport, setBusyExport] = useState(false);
  const [busyImport, setBusyImport] = useState(false);
  const [importMode, setImportMode] = useState<"merge" | "replace">("merge");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [confirmReplace, setConfirmReplace] = useState(false);

  useEffect(() => {
    if (open) {
      try {
        const stored = localStorage.getItem(LAST_BACKUP_KEY);
        setLastBackup(stored);
      } catch {
        /* sessizce geç */
      }
      setSelectedFile(null);
      setConfirmReplace(false);
    }
  }, [open]);

  const handleExport = async () => {
    try {
      setBusyExport(true);
      const backup = await createBackupData();
      const jsonStr = JSON.stringify(backup, null, 2);
      const blob = new Blob([jsonStr], { type: "application/json" });
      const url = URL.createObjectURL(blob);

      const now = new Date();
      const dateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
        now.getDate()
      ).padStart(2, "0")}`;
      const fileName = `kirmizi-kalem-yedek-${dateStr}.json`;

      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      const nowFmt = new Intl.DateTimeFormat("tr-TR", {
        day: "numeric",
        month: "long",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }).format(now);
      setLastBackup(nowFmt);

      toast(`${backup.questions.length} soru başarıyla dışa aktarıldı.`, { tone: "leaf" });
    } catch (err) {
      console.error("Yedekleme hatası:", err);
      toast("Yedek dosyası oluşturulamadı.", { tone: "pen" });
    } finally {
      setBusyExport(false);
    }
  };

  const handleFileChange = (file: File | undefined) => {
    if (!file) return;
    if (!file.name.endsWith(".json") && file.type !== "application/json") {
      toast("Lütfen geçerli bir .json yedek dosyası seçin.", { tone: "pen" });
      return;
    }
    setSelectedFile(file);
  };

  const handleImport = async () => {
    if (!selectedFile) return;

    try {
      setBusyImport(true);
      const text = await selectedFile.text();
      const { count, skipped } = await restoreBackupData(text, importMode);
      await store.refreshFromDB();
      if (importMode === "merge" && skipped > 0) {
        toast(`${count} yeni soru eklendi, ${skipped} mevcut soru korundu.`, { tone: "leaf" });
      } else {
        toast(`${count} soru başarıyla yüklendi!`, { tone: "leaf" });
      }
      setSelectedFile(null);
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Yedek geri yüklenemedi.";
      toast(msg, { tone: "pen" });
    } finally {
      setBusyImport(false);
      setConfirmReplace(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} wide>
      <div className="p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4 border-b border-dashed border-ink/15 pb-5">
          <div className="flex items-center gap-3">
            <LogoMark className="h-10 w-10 shrink-0" />
            <div>
              <h2 className="font-display font-extrabold text-2xl tracking-tight text-ink">
                Verilerim ve Yedekleme
              </h2>
              <p className="font-mono text-[11px] uppercase tracking-wider text-soft mt-0.5">
                Local-First • Güvenli Yerel Depolama
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Yedekleme penceresini kapat"
            className="btn-press flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-soft hover:bg-ink/5 hover:text-ink focus:outline-none focus:ring-2 focus:ring-pen/40"
          >
            <IconX className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 rounded-xl bg-card border border-ink/10 p-4">
          <p className="text-[13.5px] leading-relaxed text-soft">
            Kırmızı Kalem verilerinizi ve fotoğraflarınızı cihazınızdaki <strong className="text-ink">IndexedDB</strong> veritabanında güvenle saklar. Başka bir cihaza geçmek veya arşivlemek için yedek oluşturabilir ya da önceki yedeğinizi geri yükleyebilirsiniz.
          </p>
          {lastBackup && (
            <p className="mt-2.5 font-mono text-[11.5px] text-leaf font-semibold">
              ✓ Son yedekleme: {lastBackup}
            </p>
          )}
        </div>

        <div className="mt-6 grid sm:grid-cols-2 gap-5">
          {/* YEDEK OLUŞTUR */}
          <div className="rounded-2xl border border-ink/15 bg-paper/70 p-5 flex flex-col justify-between">
            <div>
              <h3 className="font-display font-extrabold text-lg text-ink flex items-center gap-2">
                <IconDownload className="w-5 h-5 text-pen" /> Yedek Oluştur
              </h3>
              <p className="mt-2 text-xs text-soft leading-relaxed">
                Tüm sorularınızı, çözümlerinizi, tekrar geçmişinizi ve fotoğraflarınızı tek bir JSON dosyası olarak indirin.
              </p>
            </div>

            <div className="mt-5">
              <button
                onClick={handleExport}
                disabled={busyExport}
                className="btn-press w-full inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-pen px-4 py-2.5 text-sm font-bold text-white shadow-md shadow-pen/25 hover:bg-pen-deep focus:outline-none"
              >
                {busyExport ? (
                  <span className="w-5 h-5 rounded-full border-2 border-white/40 border-t-white animate-spin" />
                ) : (
                  <>
                    <IconDownload className="h-4 w-4" /> Yedeği İndir (.json)
                  </>
                )}
              </button>
            </div>
          </div>

          {/* YEDEĞİ GERİ YÜKLE */}
          <div className="rounded-2xl border border-ink/15 bg-paper/70 p-5 flex flex-col justify-between">
            <div>
              <h3 className="font-display font-extrabold text-lg text-ink flex items-center gap-2">
                <IconBookOpen className="w-5 h-5 text-leaf" /> Yedeği Geri Yükle
              </h3>
              <p className="mt-2 text-xs text-soft leading-relaxed">
                Daha önce indirdiğiniz bir <code>.json</code> yedek dosyasını seçerek sorularınızı geri getirin.
              </p>

              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                className="hidden"
                onChange={(e) => {
                  handleFileChange(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />

              <div className="mt-3">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="btn-press w-full rounded-xl border border-dashed border-ink/30 px-3 py-2 text-xs font-semibold text-soft hover:text-ink hover:border-ink/60 text-center truncate"
                >
                  {selectedFile ? `Seçildi: ${selectedFile.name}` : "Dosya seç (.json)"}
                </button>
              </div>

              {selectedFile && (
                <div className="mt-3 space-y-2">
                  <p className="font-mono text-[11px] uppercase tracking-wider text-soft font-semibold">
                    Yükleme Modu:
                  </p>
                  <div className="flex gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => setImportMode("merge")}
                      className={`btn-press flex-1 rounded-lg px-2.5 py-1.5 border font-semibold ${
                        importMode === "merge"
                          ? "bg-ink text-paper border-ink"
                          : "bg-white/60 text-soft border-ink/15"
                      }`}
                    >
                      Birleştir (Merge)
                    </button>
                    <button
                      type="button"
                      onClick={() => setImportMode("replace")}
                      className={`btn-press flex-1 rounded-lg px-2.5 py-1.5 border font-semibold ${
                        importMode === "replace"
                          ? "bg-pen text-white border-pen"
                          : "bg-white/60 text-soft border-ink/15"
                      }`}
                    >
                      Üzerine Yaz
                    </button>
                  </div>
                  <p className="text-[11px] text-faint italic leading-tight">
                    {importMode === "merge"
                      ? "Mevcut sorularınız ve ilerlemeniz korunur, yalnızca yeni sorular eklenir."
                      : "Dikkat: Mevcut sorular silinir ve sadece bu yedek dosyasındakiler yüklenir."}
                  </p>
                </div>
              )}
            </div>

            <div className="mt-5">
              {selectedFile && importMode === "replace" && !confirmReplace ? (
                <button
                  onClick={() => setConfirmReplace(true)}
                  className="btn-press w-full inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-pen text-white px-4 py-2.5 text-sm font-bold shadow hover:bg-pen-deep"
                >
                  Mevcut verilerin yerine yükle
                </button>
              ) : (
                <button
                  onClick={handleImport}
                  disabled={!selectedFile || busyImport}
                  className="btn-press w-full inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-leaf px-4 py-2.5 text-sm font-bold text-white shadow-md shadow-leaf/25 hover:bg-leaf-deep disabled:opacity-50 disabled:pointer-events-none focus:outline-none"
                >
                  {busyImport ? (
                    <span className="w-5 h-5 rounded-full border-2 border-white/40 border-t-white animate-spin" />
                  ) : (
                    <>
                      <IconCheck className="h-4 w-4" />{" "}
                      {confirmReplace ? "Onayla ve Geri Yükle" : "Yedeği İçeri Aktar"}
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            onClick={onClose}
            className="btn-press min-h-[44px] rounded-xl border border-ink/15 px-6 py-2.5 text-sm font-bold text-soft hover:text-ink focus:outline-none"
          >
            Kapat
          </button>
        </div>
      </div>
    </Modal>
  );
}
