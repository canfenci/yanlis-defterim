import React, { useEffect, useState } from "react";
import { Modal } from "./ui";
import {
  IconDownload,
  IconShare,
  IconMoreVertical,
  IconX,
  IconCheck,
  IconDeviceMobile,
  LogoMark,
  IconHelp,
} from "./icons";

export interface BIPEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: string }>;
}

export type Platform = "ios" | "android" | "other";

export function getPlatform(): Platform {
  if (typeof navigator === "undefined") return "other";
  const ua = navigator.userAgent || "";
  const isIOS =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  if (isIOS) return "ios";
  if (/android/i.test(ua)) return "android";
  return "other";
}

export function checkIsStandalone(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia?.("(display-mode: standalone)").matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true ||
    document.referrer.includes("android-app://")
  );
}

const STORAGE_KEY_DISMISSED = "kirmizi_kalem_install_banner_dismissed";

interface BannerProps {
  installEvt: BIPEvent | null;
  onOpenHelp: () => void;
  onPromptInstall?: () => void;
}

export function InstallBanner({ installEvt, onOpenHelp, onPromptInstall }: BannerProps) {
  const [standalone, setStandalone] = useState(false);
  const [dismissed, setDismissed] = useState(true);
  const [platform, setPlatform] = useState<Platform>("other");

  useEffect(() => {
    setStandalone(checkIsStandalone());
    setPlatform(getPlatform());
    const isDismissed = sessionStorage.getItem(STORAGE_KEY_DISMISSED) === "1";
    setDismissed(isDismissed);
  }, []);

  if (standalone || dismissed) return null;

  const handleDismiss = () => {
    sessionStorage.setItem(STORAGE_KEY_DISMISSED, "1");
    setDismissed(true);
  };

  return (
    <aside
      aria-label="Uygulamayı yükle bilgilendirmesi"
      className="anim-pop relative mb-6 rounded-2xl border-2 border-dashed border-ink/25 bg-card/95 p-4 sm:p-5 shadow-sm backdrop-blur-sm"
    >
      <button
        onClick={handleDismiss}
        aria-label="Kurulum bildirimini kapat"
        className="btn-press absolute right-3 top-3 flex h-11 w-11 items-center justify-center rounded-xl text-soft hover:bg-ink/5 hover:text-ink focus:outline-none focus:ring-2 focus:ring-pen/40"
      >
        <IconX className="h-5 w-5" />
      </button>

      <div className="flex flex-col sm:flex-row sm:items-start gap-3.5 pr-10 sm:pr-12">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-pen-tint text-pen border border-pen/20">
          <IconDeviceMobile className="h-6 w-6" />
        </div>

        <div className="flex-1 min-w-0">
          {/* Platforma göre içerik */}
          {platform === "ios" ? (
            <div>
              <h3 className="font-display font-extrabold text-lg text-ink">
                iPhone veya iPad’e yükle
              </h3>
              <p className="mt-1 text-[13.5px] leading-relaxed text-soft">
                Kırmızı Kalem’i uygulama gibi kullanmak için Safari’de Paylaş düğmesine dokun ve ‘Ana Ekrana Ekle’ seçeneğini seç.
              </p>
              <ol className="mt-3 space-y-1.5 font-mono text-[12px] text-ink/80 bg-paper/80 rounded-xl p-3 border border-ink/10">
                <li className="flex items-center gap-2">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-ink/10 font-bold text-[10px]">1</span>
                  Safari’de bu sayfayı aç.
                </li>
                <li className="flex items-center gap-2">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-ink/10 font-bold text-[10px]">2</span>
                  Paylaş simgesine (<IconShare className="inline h-3.5 w-3.5 text-pen" />) dokun.
                </li>
                <li className="flex items-center gap-2">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-ink/10 font-bold text-[10px]">3</span>
                  “Ana Ekrana Ekle” seçeneğini seç.
                </li>
                <li className="flex items-center gap-2">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-ink/10 font-bold text-[10px]">4</span>
                  Sağ üstteki “Ekle” düğmesine dokun.
                </li>
              </ol>
            </div>
          ) : platform === "android" ? (
            <div>
              <h3 className="font-display font-extrabold text-lg text-ink">
                {installEvt ? "Kırmızı Kalem’i Yükle" : "Android’e yükle"}
              </h3>
              <p className="mt-1 text-[13.5px] leading-relaxed text-soft">
                {installEvt
                  ? "Uygulama mağazasına gerek olmadan tek dokunuşla ana ekranına ekle, tam ekran ve çevrimdışı kullan."
                  : "Uygulamayı ana ekranına ekleyerek tam ekran ve çevrimdışı olarak kullanabilirsin."}
              </p>

              {!installEvt && (
                <ol className="mt-3 space-y-1.5 font-mono text-[12px] text-ink/80 bg-paper/80 rounded-xl p-3 border border-ink/10">
                  <li className="flex items-center gap-2">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-ink/10 font-bold text-[10px]">1</span>
                    Chrome’da bu sayfayı aç.
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-ink/10 font-bold text-[10px]">2</span>
                    Sağ üstteki üç nokta menüsüne (<IconMoreVertical className="inline h-3.5 w-3.5 text-pen" />) dokun.
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-ink/10 font-bold text-[10px]">3</span>
                    “Uygulamayı yükle” veya “Ana ekrana ekle” seçeneğini seç.
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-ink/10 font-bold text-[10px]">4</span>
                    Yüklemeyi onayla.
                  </li>
                </ol>
              )}
            </div>
          ) : (
            <div>
              <h3 className="font-display font-extrabold text-lg text-ink">
                {installEvt ? "Kırmızı Kalem’i Yükle" : "Ana Ekrana Ekle"}
              </h3>
              <p className="mt-1 text-[13.5px] leading-relaxed text-soft">
                {installEvt
                  ? "Kırmızı Kalem'i cihazına uygulama olarak yükleyebilir, çevrimdışı olarak soru çözmeye devam edebilirsin."
                  : "Tarayıcınız destekliyorsa menüden ‘Ana ekrana ekle’ veya ‘Uygulamayı yükle’ seçeneğini kullanabilirsiniz."}
              </p>
            </div>
          )}

          {/* Eylem butonları */}
          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            {installEvt && onPromptInstall && (
              <button
                onClick={onPromptInstall}
                className="btn-press inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-pen px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-pen/25 hover:bg-pen-deep focus:outline-none focus:ring-2 focus:ring-pen/40"
              >
                <IconDownload className="h-4 w-4" /> Uygulamayı Yükle
              </button>
            )}

            <button
              onClick={onOpenHelp}
              className="btn-press inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-ink/15 bg-paper px-4 py-2.5 text-sm font-semibold text-ink hover:border-ink/30 focus:outline-none focus:ring-2 focus:ring-ink/20"
            >
              <IconHelp className="h-4 w-4 text-soft" /> Nasıl yüklenir?
            </button>

            <button
              onClick={handleDismiss}
              className="btn-press inline-flex min-h-[44px] items-center justify-center rounded-xl px-3 py-2.5 text-sm font-semibold text-soft hover:text-ink focus:outline-none"
            >
              Daha sonra
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}

interface HelpModalProps {
  open: boolean;
  onClose: () => void;
  installEvt?: BIPEvent | null;
  onPromptInstall?: () => void;
}

export function InstallHelpModal({ open, onClose, installEvt, onPromptInstall }: HelpModalProps) {
  return (
    <Modal open={open} onClose={onClose} wide>
      <div className="p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4 border-b border-dashed border-ink/15 pb-5">
          <div className="flex items-center gap-3">
            <LogoMark className="h-10 w-10 shrink-0" />
            <div>
              <h2 className="font-display font-extrabold text-2xl tracking-tight text-ink">
                Uygulama Kurulum Rehberi
              </h2>
              <p className="font-mono text-[11px] uppercase tracking-wider text-soft mt-0.5">
                Kırmızı Kalem • Progressive Web App (PWA)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Rehberi kapat"
            className="btn-press flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-soft hover:bg-ink/5 hover:text-ink focus:outline-none focus:ring-2 focus:ring-pen/40"
          >
            <IconX className="h-5 w-5" />
          </button>
        </div>

        {/* GENEL AÇIKLAMA */}
        <div className="mt-5 rounded-xl bg-hl/40 border border-hl-deep/20 p-4">
          <p className="text-[14px] font-medium leading-relaxed text-ink">
            Kırmızı Kalem, PWA (Progressive Web App — İlerlemeli Web Uygulaması) olarak telefonuna veya tabletine yüklenebilir. Uygulama mağazasından indirmen gerekmez.
          </p>
        </div>

        {installEvt && onPromptInstall && (
          <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-leaf/40 bg-leaf-tint p-4">
            <div>
              <p className="font-display font-bold text-sm text-ink">Tarayıcınız hazır!</p>
              <p className="text-xs text-soft">Tek dokunuşla hemen yükleyebilirsiniz.</p>
            </div>
            <button
              onClick={() => {
                onPromptInstall();
                onClose();
              }}
              className="btn-press inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl bg-leaf px-4 py-2 text-sm font-bold text-white shadow hover:bg-leaf-deep"
            >
              <IconDownload className="h-4 w-4" /> Yükle
            </button>
          </div>
        )}

        <div className="mt-6 grid md:grid-cols-2 gap-6">
          {/* ANDROID — GOOGLE CHROME */}
          <div className="rounded-2xl border border-ink/15 bg-paper/70 p-5">
            <div className="flex items-center gap-2">
              <span className="font-display font-extrabold text-[15px] uppercase tracking-wider text-pen">
                Android — Google Chrome
              </span>
            </div>

            <ol className="mt-4 space-y-3 font-mono text-[12.5px] leading-snug text-ink/90">
              <li className="flex items-start gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-ink text-paper font-bold text-[11px]">
                  1
                </span>
                <span>Google Chrome’u aç.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-ink text-paper font-bold text-[11px]">
                  2
                </span>
                <span className="break-all">
                  <code className="text-soft">https://canfenci.github.io/yanlis-defterim/</code> adresine gir.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-ink text-paper font-bold text-[11px]">
                  3
                </span>
                <span>
                  Sağ üst köşedeki üç nokta (<IconMoreVertical className="inline h-3.5 w-3.5 text-pen" />) menüsüne dokun.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-ink text-paper font-bold text-[11px]">
                  4
                </span>
                <span>“Uygulamayı yükle” veya “Ana ekrana ekle” seçeneğine dokun.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-ink text-paper font-bold text-[11px]">
                  5
                </span>
                <span>Yükle/Ekle seçeneğini onayla.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-leaf text-white font-bold text-[11px]">
                  ✓
                </span>
                <span className="text-leaf font-bold">Kırmızı Kalem simgesi ana ekrana eklenir.</span>
              </li>
            </ol>
          </div>

          {/* iPHONE / iPAD — SAFARI */}
          <div className="rounded-2xl border border-ink/15 bg-paper/70 p-5">
            <div className="flex items-center gap-2">
              <span className="font-display font-extrabold text-[15px] uppercase tracking-wider text-pen">
                iPhone / iPad — Safari
              </span>
            </div>

            <ol className="mt-4 space-y-3 font-mono text-[12.5px] leading-snug text-ink/90">
              <li className="flex items-start gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-ink text-paper font-bold text-[11px]">
                  1
                </span>
                <span>Safari’yi aç.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-ink text-paper font-bold text-[11px]">
                  2
                </span>
                <span className="break-all">
                  <code className="text-soft">https://canfenci.github.io/yanlis-defterim/</code> adresine gir.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-ink text-paper font-bold text-[11px]">
                  3
                </span>
                <span>
                  Paylaş simgesine (<IconShare className="inline h-3.5 w-3.5 text-pen" />) dokun.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-ink text-paper font-bold text-[11px]">
                  4
                </span>
                <span>Menüden “Ana Ekrana Ekle” seçeneğini seç.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-ink text-paper font-bold text-[11px]">
                  5
                </span>
                <span>Uygulama adının “Kırmızı Kalem” olduğunu kontrol et.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-ink text-paper font-bold text-[11px]">
                  6
                </span>
                <span>Sağ üstteki “Ekle” düğmesine dokun.</span>
              </li>
            </ol>

            <div className="mt-4 rounded-xl border border-pen/20 bg-pen-tint/70 p-3 text-[12px] text-soft">
              <strong className="text-pen">İpucu:</strong> iPhone ve iPad’de en sorunsuz kurulum için sayfayı Safari ile aç.
            </div>
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            onClick={onClose}
            className="btn-press min-h-[44px] rounded-xl bg-ink px-6 py-2.5 text-sm font-bold text-paper hover:bg-ink/85 focus:outline-none focus:ring-2 focus:ring-ink/30"
          >
            Anladım
          </button>
        </div>
      </div>
    </Modal>
  );
}
