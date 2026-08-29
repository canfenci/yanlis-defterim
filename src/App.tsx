import React, { useEffect, useMemo, useState } from "react";
import { WrongQuestion, isDue, calcStreak } from "./types";
import { useWrongStore, NewQuestion } from "./lib/store";
import { ToastProvider, useToast, Lightbox } from "./components/ui";
import NotebookView from "./components/NotebookView";
import ReviewView from "./components/ReviewView";
import StatsView from "./components/StatsView";
import AddSheet from "./components/AddSheet";
import BackupModal from "./components/BackupModal";
import {
  InstallBanner,
  InstallHelpModal,
  checkIsStandalone,
  BIPEvent,
} from "./components/InstallGuidance";
import {
  LogoMark,
  IconNotebook,
  IconRepeat,
  IconChart,
  IconPlus,
  IconDownload,
  IconFlame,
  IconHelp,
  IconBookOpen,
} from "./components/icons";

type Tab = "defter" | "tekrar" | "istatistik";

export default function App() {
  return (
    <ToastProvider>
      <Shell />
    </ToastProvider>
  );
}

function Shell() {
  const store = useWrongStore();
  const toast = useToast();
  const [tab, setTab] = useState<Tab>("defter");
  const [addOpen, setAddOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [backupOpen, setBackupOpen] = useState(false);
  const [editing, setEditing] = useState<WrongQuestion | null>(null);
  const [lightbox, setLightbox] = useState<{ src: string; caption: string } | null>(null);
  const [installEvt, setInstallEvt] = useState<BIPEvent | null>(null);
  const [standalone, setStandalone] = useState(false);

  useEffect(() => {
    setStandalone(checkIsStandalone());
  }, []);

  useEffect(() => {
    const onBip = (e: Event) => {
      e.preventDefault();
      setInstallEvt(e as BIPEvent);
    };
    window.addEventListener("beforeinstallprompt", onBip);
    return () => window.removeEventListener("beforeinstallprompt", onBip);
  }, []);

  useEffect(() => {
    if (store.storageError) {
      toast(store.storageError, { tone: "pen" });
    }
  }, [store.storageError, toast]);

  const dueCount = useMemo(
    () => store.questions.filter((q) => isDue(q)).length,
    [store.questions]
  );
  const streak = useMemo(() => calcStreak(store.questions), [store.questions]);
  const masteredCount = useMemo(
    () => store.questions.filter((q) => q.status === "ogrenildi").length,
    [store.questions]
  );

  const openAdd = () => {
    setEditing(null);
    setAddOpen(true);
  };
  const openEdit = (q: WrongQuestion) => {
    setEditing(q);
    setAddOpen(true);
  };
  const handleSave = async (data: NewQuestion, editId?: string) => {
    try {
      if (editId) {
        await store.updateQuestion(editId, data);
        toast("Soru güncellendi.", { tone: "ink" });
      } else {
        await store.addQuestion(data);
        toast("Deftere işlendi. Çözüm notunu bir kez daha oku — tekrar modunda lazım olacak.", {
          tone: "leaf",
        });
      }
      setAddOpen(false);
      setEditing(null);
    } catch {
      // toast already handled by storageError effect
    }
  };

  const promptInstall = async () => {
    if (!installEvt) return;
    await installEvt.prompt();
    const choice = await installEvt.userChoice;
    if (choice.outcome === "accepted") toast("Uygulama ana ekrana ekleniyor.", { tone: "leaf" });
    setInstallEvt(null);
  };

  const openImage = (src: string, caption: string) => setLightbox({ src, caption });

  const navItems: { key: Tab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { key: "defter", label: "Defter", icon: <IconNotebook className="w-5 h-5" /> },
    { key: "tekrar", label: "Tekrar", icon: <IconRepeat className="w-5 h-5" />, badge: dueCount },
    { key: "istatistik", label: "İstatistik", icon: <IconChart className="w-5 h-5" /> },
  ];

  return (
    <div className="min-h-screen">
      {/* dekoratif karalamalar */}
      <svg
        className="hidden lg:block fixed top-16 right-10 w-28 h-28 text-ink/[0.07] pointer-events-none anim-wiggle"
        viewBox="0 0 100 100"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        aria-hidden="true"
      >
        <path d="M50 12c22 0 38 15 38.5 36 .5 21-16.5 38.5-38 39C29 87.5 12.5 70.5 12 49.5 11.5 28.5 29 12.3 51.5 12" />
        <path d="m35 35 30 31M65 36 36 65" />
      </svg>
      <svg
        className="hidden lg:block fixed bottom-24 right-16 w-20 h-20 text-pen/10 pointer-events-none"
        viewBox="0 0 100 100"
        fill="none"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
        aria-hidden="true"
      >
        <path d="M50 8v84M8 50h84M20 20l60 60M80 20 20 80" />
      </svg>

      {/* masaüstü sol ray */}
      <aside className="hidden md:flex fixed inset-y-0 left-0 w-60 flex-col border-r border-ink/10 bg-card/75 backdrop-blur-sm z-40">
        <div className="px-5 pt-6 pb-5 border-b border-dashed border-ink/15">
          <button onClick={() => setTab("defter")} className="btn-press flex items-center gap-3 text-left">
            <LogoMark className="w-10 h-10" />
            <span>
              <span className="block font-display font-extrabold text-xl leading-none tracking-tight text-ink">
                Kırmızı Kalem
              </span>
              <span className="block font-mono text-[9.5px] uppercase tracking-[0.14em] text-pen font-semibold mt-1">
                Yanlışını kaydet • Öğren
              </span>
            </span>
          </button>
        </div>

        <nav className="p-3 space-y-1">
          {navItems.map((item) => {
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                onClick={() => setTab(item.key)}
                className={`btn-press w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[14px] font-semibold transition-colors ${
                  active ? "bg-ink text-paper shadow-md" : "text-soft hover:bg-ink/5 hover:text-ink"
                }`}
              >
                {item.icon}
                {item.label}
                {typeof item.badge === "number" && item.badge > 0 && (
                  <span
                    className={`ml-auto font-mono text-[11px] font-bold rounded-full min-w-5 h-5 px-1 flex items-center justify-center ${
                      active ? "bg-hl text-ink" : "bg-pen text-white"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
          <button
            onClick={openAdd}
            className="btn-press w-full flex items-center justify-center gap-2 rounded-xl bg-pen text-white font-bold px-3.5 py-3 mt-3 shadow-lg shadow-pen/25 hover:bg-pen-deep"
          >
            <IconPlus className="w-5 h-5" /> Yanlış işle
          </button>
        </nav>

        <div className="mt-auto p-4 space-y-3">
          <div className="rounded-xl border border-ink/10 bg-paper/80 px-3.5 py-3">
            <div className="flex items-center justify-between text-[13px]">
              <span className="text-soft flex items-center gap-1.5">
                <IconFlame className={`w-4 h-4 ${streak > 0 ? "text-pen" : "text-faint"}`} /> Günlük seri
              </span>
              <strong className="font-display text-lg">{streak} gün</strong>
            </div>
            <div className="mt-2 flex items-center justify-between text-[13px]">
              <span className="text-soft">Kalıcı öğrenilen</span>
              <strong className="font-display text-lg text-leaf">{masteredCount}</strong>
            </div>
          </div>

          <div className="space-y-1.5">
            {installEvt ? (
              <button
                onClick={promptInstall}
                className="btn-press w-full flex items-center justify-center gap-2 rounded-xl bg-pen text-white font-semibold text-[13px] px-3 py-2.5 shadow-md shadow-pen/20 hover:bg-pen-deep"
              >
                <IconDownload className="w-4 h-4" /> Uygulamayı yükle
              </button>
            ) : !standalone ? (
              <button
                onClick={() => setHelpOpen(true)}
                className="btn-press w-full flex items-center justify-center gap-2 rounded-xl border border-ink/20 text-ink font-semibold text-[13px] px-3 py-2 hover:bg-ink/5"
              >
                <IconHelp className="w-4 h-4 text-soft" /> Nasıl yüklenir?
              </button>
            ) : null}

            <button
              onClick={() => setBackupOpen(true)}
              className="btn-press w-full flex items-center justify-center gap-2 rounded-xl border border-ink/15 text-soft hover:text-ink font-semibold text-[12.5px] px-3 py-2 hover:bg-ink/5"
            >
              <IconBookOpen className="w-4 h-4 text-soft" /> Verilerim & Yedek
            </button>
          </div>

          <p className="font-mono text-[10px] text-faint leading-relaxed px-1">
            IndexedDB • Çevrimdışı çalışır{standalone ? " • yüklü" : ""}.
          </p>
        </div>
      </aside>

      {/* defter kenar çizgisi (masaüstü) */}
      <div className="hidden md:block fixed inset-y-0 left-[17.25rem] w-px bg-pen/20 pointer-events-none" aria-hidden="true" />

      {/* mobil üst bar */}
      <header className="md:hidden sticky top-0 z-40 bg-paper/90 backdrop-blur border-b border-ink/10">
        <div className="flex items-center justify-between px-4 h-14">
          <button onClick={() => setTab("defter")} className="btn-press flex items-center gap-2.5">
            <LogoMark className="w-8 h-8" />
            <span className="font-display font-extrabold text-lg leading-none tracking-tight text-ink">
              Kırmızı Kalem
            </span>
          </button>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 font-mono text-[12px] font-semibold text-ink bg-card border border-ink/15 rounded-full px-2.5 py-1">
              <IconFlame className={`w-3.5 h-3.5 ${streak > 0 ? "text-pen" : "text-faint"}`} />
              {streak}
            </span>
            {installEvt ? (
              <button
                onClick={promptInstall}
                className="btn-press w-9 h-9 rounded-full bg-pen text-white flex items-center justify-center shadow"
                aria-label="Uygulamayı yükle"
              >
                <IconDownload className="w-4.5 h-4.5" />
              </button>
            ) : !standalone ? (
              <button
                onClick={() => setHelpOpen(true)}
                className="btn-press w-9 h-9 rounded-full bg-card border border-ink/15 text-soft hover:text-ink flex items-center justify-center"
                aria-label="Nasıl yüklenir rehberi"
              >
                <IconHelp className="w-4.5 h-4.5" />
              </button>
            ) : null}
          </div>
        </div>
      </header>

      {/* içerik */}
      <main className="md:pl-60">
        <div className="max-w-3xl xl:max-w-4xl mx-auto px-4 sm:px-6 pt-5 md:pt-10 pb-32 md:pb-16">
          {/* PWA Kurulum Bildirimi */}
          <InstallBanner
            installEvt={installEvt}
            onOpenHelp={() => setHelpOpen(true)}
            onPromptInstall={promptInstall}
          />

          <div key={tab} className="anim-fade">
            {tab === "defter" && (
              <NotebookView
                store={store}
                onAdd={openAdd}
                onEdit={openEdit}
                onOpenImage={openImage}
              />
            )}
            {tab === "tekrar" && (
              <ReviewView store={store} onExit={() => setTab("defter")} onOpenImage={openImage} />
            )}
            {tab === "istatistik" && (
              <StatsView store={store} onOpenBackup={() => setBackupOpen(true)} />
            )}
          </div>
        </div>
      </main>

      {/* mobil alt gezinme */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-card/95 backdrop-blur border-t border-ink/10 pb-[env(safe-area-inset-bottom)]">
        <div className="grid grid-cols-5 items-end">
          <MobileTab
            active={tab === "defter"}
            onClick={() => setTab("defter")}
            label="Defter"
            icon={<IconNotebook className="w-5.5 h-5.5" />}
          />
          <MobileTab
            active={tab === "tekrar"}
            onClick={() => setTab("tekrar")}
            label="Tekrar"
            icon={<IconRepeat className="w-5.5 h-5.5" />}
            badge={dueCount}
          />
          <div className="flex justify-center">
            <button
              onClick={openAdd}
              aria-label="Yeni yanlış ekle"
              className="btn-press -mt-7 w-15 h-15 rounded-full bg-pen text-white shadow-xl shadow-pen/40 flex items-center justify-center border-4 border-paper hover:bg-pen-deep"
            >
              <IconPlus className="w-7 h-7" />
            </button>
          </div>
          <MobileTab
            active={tab === "istatistik"}
            onClick={() => setTab("istatistik")}
            label="İstatistik"
            icon={<IconChart className="w-5.5 h-5.5" />}
          />
          <MobileTab
            active={false}
            onClick={openAdd}
            label="Ekle"
            icon={<IconPlus className="w-5.5 h-5.5" />}
          />
        </div>
      </nav>

      {/* katmanlar */}
      <AddSheet open={addOpen} initial={editing} onClose={() => setAddOpen(false)} onSave={handleSave} />
      <Lightbox
        src={lightbox?.src ?? null}
        caption={lightbox?.caption}
        onClose={() => setLightbox(null)}
      />
      <InstallHelpModal
        open={helpOpen}
        onClose={() => setHelpOpen(false)}
        installEvt={installEvt}
        onPromptInstall={promptInstall}
      />
      <BackupModal
        open={backupOpen}
        onClose={() => setBackupOpen(false)}
        store={store}
      />
    </div>
  );
}

function MobileTab({
  active,
  onClick,
  label,
  icon,
  badge,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  icon: React.ReactNode;
  badge?: number;
}) {
  return (
    <button
      onClick={onClick}
      className={`relative flex flex-col items-center gap-0.5 py-2.5 text-[10px] font-semibold transition-colors ${
        active ? "text-pen" : "text-faint hover:text-ink"
      }`}
    >
      <span className="relative">
        {icon}
        {typeof badge === "number" && badge > 0 && (
          <span className="absolute -top-1.5 -right-2 min-w-4 h-4 px-0.5 rounded-full bg-pen text-white font-mono text-[9px] font-bold flex items-center justify-center">
            {badge}
          </span>
        )}
      </span>
      {label}
      <span
        className={`absolute top-0 h-0.5 w-8 rounded-full bg-pen transition-all duration-300 ${
          active ? "opacity-100 scale-x-100" : "opacity-0 scale-x-0"
        }`}
      />
    </button>
  );
}
