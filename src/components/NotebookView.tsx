import React, { useMemo, useState } from "react";
import {
  WrongQuestion,
  Status,
  ExamTrack,
  subjectsFor,
  subjectOf,
  calcStreak,
  isDue,
} from "../types";
import { Store } from "../lib/store";
import { useExamCountdowns } from "../lib/examSchedule";
import QuestionCard from "./QuestionCard";
import { useToast, useCountUp } from "./ui";
import {
  IconSearch,
  IconPlus,
  IconFlame,
  IconChevronDown,
  IconX,
  LogoMark,
} from "./icons";

type StatusFilter = "hepsi" | Status;

interface Props {
  store: Store;
  onAdd: () => void;
  onEdit: (q: WrongQuestion) => void;
  onOpenImage: (src: string, caption: string) => void;
}

export default function NotebookView({ store, onAdd, onEdit, onOpenImage }: Props) {
  const toast = useToast();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("hepsi");
  const [subjectFilter, setSubjectFilter] = useState<string>("all");
  const [examFilter, setExamFilterState] = useState<ExamTrack | "all">(() => {
    try {
      const saved = localStorage.getItem("yanlis-defteri:exam");
      if (saved === "lgs" || saved === "yks") return saved;
    } catch {
      /* yoksay */
    }
    return "all";
  });

  const setExamFilter = (next: ExamTrack | "all") => {
    setExamFilterState(next);
    try {
      if (next === "lgs" || next === "yks") {
        localStorage.setItem("yanlis-defteri:exam", next);
      }
    } catch {
      /* yoksay */
    }
  };

  const countdowns = useExamCountdowns();
  const activeCountdown =
    examFilter === "lgs"
      ? countdowns.lgs
      : examFilter === "yks"
      ? countdowns.yks
      : null;
  const [showMastered, setShowMastered] = useState(false);

  const { questions } = store;

  const inTrack = useMemo(
    () => questions.filter((q) => examFilter === "all" || q.exam === examFilter),
    [questions, examFilter]
  );
  const pending = useMemo(() => inTrack.filter((q) => q.status !== "ogrenildi"), [inTrack]);
  const mastered = useMemo(() => inTrack.filter((q) => q.status === "ogrenildi"), [inTrack]);
  const totalPending = useMemo(() => questions.filter((q) => q.status !== "ogrenildi").length, [questions]);
  const totalMastered = useMemo(() => questions.filter((q) => q.status === "ogrenildi").length, [questions]);
  const streak = useMemo(() => calcStreak(questions), [questions]);
  const dueCount = useMemo(() => questions.filter((q) => isDue(q)).length, [questions]);

  const nPending = useCountUp(totalPending);
  const nMastered = useCountUp(totalMastered);
  const nStreak = useCountUp(streak);

  const todayLine = useMemo(
    () =>
      new Intl.DateTimeFormat("tr-TR", {
        weekday: "long",
        day: "numeric",
        month: "long",
      }).format(new Date()),
    []
  );



  const matches = (q: WrongQuestion) => {
    const s = query.trim().toLocaleLowerCase("tr");
    if (!s) return true;
    return [q.text, q.topic, q.source, q.note, subjectOf(q.subject).label]
      .join(" ")
      .toLocaleLowerCase("tr")
      .includes(s);
  };

  const filteredPending = useMemo(
    () =>
      pending
        .filter((q) => (statusFilter === "hepsi" || statusFilter === "ogrenildi" ? statusFilter !== "ogrenildi" : q.status === statusFilter))
        .filter((q) => subjectFilter === "all" || q.subject === subjectFilter)
        .filter(matches)
        .sort((a, b) => b.createdAt - a.createdAt),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [pending, statusFilter, subjectFilter, query]
  );

  const filteredMastered = useMemo(
    () =>
      mastered
        .filter((q) => subjectFilter === "all" || q.subject === subjectFilter)
        .filter(matches)
        .sort((a, b) => b.createdAt - a.createdAt),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [mastered, subjectFilter, query]
  );

  const subjectCounts = useMemo(() => {
    const m = new Map<string, number>();
    for (const q of inTrack) m.set(q.subject, (m.get(q.subject) ?? 0) + 1);
    return m;
  }, [inTrack]);

  const handleMaster = (id: string) => {
    store.masterQuestion(id);
    toast("Öğrenildi — kalıcı kutuya taşındı.", { tone: "leaf" });
  };
  const handleUnmaster = (id: string) => {
    store.unmasterQuestion(id);
    toast("Tekrar kutusuna geri alındı.", { tone: "ink" });
  };
  const handleDelete = (q: WrongQuestion) => {
    store.removeQuestion(q.id);
    toast(`"${q.topic || q.text.slice(0, 24) || "Soru"}" silindi.`, {
      tone: "pen",
      action: { label: "Geri al", onClick: () => store.restoreQuestion(q) },
    });
  };

  const statusTabs: { key: StatusFilter; label: string; count: number }[] = [
    { key: "hepsi", label: "Hepsi", count: inTrack.length },
    { key: "yeni", label: "Yeni", count: inTrack.filter((q) => q.status === "yeni").length },
    { key: "tekrar", label: "Tekrarda", count: inTrack.filter((q) => q.status === "tekrar").length },
    { key: "ogrenildi", label: "Öğrenildi", count: mastered.length },
  ];

  const nothingToShow = filteredPending.length === 0 && filteredMastered.length === 0;

  return (
    <div>
      {/* Başlık bloğu */}
      <header className="anim-rise">
        <div className="flex items-center gap-3 flex-wrap">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-soft">{todayLine}</p>
          <button
            onClick={() => setExamFilter(examFilter === "lgs" ? "all" : "lgs")}
            className={`stamp border-2 transition-all btn-press ${
              examFilter === "lgs" ? "text-ink bg-hl/70 rotate-0 scale-105" : "text-ink/70 hover:text-ink"
            }`}
            title={`${countdowns.lgs.title} — ${countdowns.lgs.detailText} (${countdowns.lgs.dateFormatted})`}
          >
            {countdowns.lgs.title} • {countdowns.lgs.badgeText}
          </button>
          <button
            onClick={() => setExamFilter(examFilter === "yks" ? "all" : "yks")}
            className={`stamp border-2 transition-all btn-press ${
              examFilter === "yks" ? "text-pen bg-pen-tint rotate-0 scale-105" : "text-pen/80 hover:text-pen"
            }`}
            title={`${countdowns.yks.title} — ${countdowns.yks.detailText} (${countdowns.yks.dateFormatted})`}
          >
            {countdowns.yks.title} • {countdowns.yks.badgeText}
          </button>
        </div>

        {/* Seçili sınav türüne göre dinamik geri sayım alanı */}
        {activeCountdown && (
          <div className="mt-2.5 inline-flex flex-wrap items-center gap-x-2.5 gap-y-1 px-3.5 py-1.5 rounded-xl border border-ink/15 bg-white/70 backdrop-blur-xs text-xs shadow-2xs anim-fade">
            <span className="font-mono font-bold text-pen uppercase tracking-wider">{activeCountdown.title}</span>
            <span className="text-ink font-semibold">{activeCountdown.detailText}</span>
            <span className="text-soft font-mono text-[11px]">• {activeCountdown.dateFormatted}</span>
          </div>
        )}
        <h1 className="mt-2 font-display font-extrabold text-[clamp(2rem,6vw,3.4rem)] leading-[1.05] tracking-tight">
          Kırmızı{" "}
          <span className="relative inline-block text-pen">
            Kalem
            <svg className="absolute -bottom-2 left-0 w-full h-3" viewBox="0 0 220 12" fill="none" aria-hidden="true">
              <path d="M3 8.5C60 3 150 2.5 217 6.5" stroke="#d8362a" strokeWidth="4" strokeLinecap="round" />
            </svg>
          </span>
        </h1>
        <p className="mt-3 text-soft text-[15px] max-w-lg leading-relaxed">
          <strong className="text-ink font-semibold">Yanlışını kaydet. Tekrar et. Öğren.</strong>{" "}
          <span className="block text-[14px] mt-0.5 text-soft">
            LGS veya YKS — yanlış yaptığın soruyu işle, nedenini dürüstçe yaz; aralıklı tekrar gerisini halleder.
          </span>
        </p>

        {/* Canlı sayaçlar */}
        <div className="mt-6 flex items-stretch gap-0 divide-x divide-dashed divide-ink/20 border-y-2 border-ink/80 py-4">
          <div className="pr-6 sm:pr-10">
            <p className="font-display font-extrabold text-4xl sm:text-5xl text-pen leading-none tabular-nums">{nPending}</p>
            <p className="mt-1.5 font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.16em] text-soft">
              bekleyen yanlış{dueCount > 0 && <span className="text-pen"> • {dueCount} tekrar sırası</span>}
            </p>
          </div>
          <div className="px-6 sm:px-10">
            <p className="font-display font-extrabold text-4xl sm:text-5xl text-leaf leading-none tabular-nums">{nMastered}</p>
            <p className="mt-1.5 font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.16em] text-soft">öğrenildi</p>
          </div>
          <div className="pl-6 sm:pl-10 flex flex-col justify-center">
            <p className="font-display font-extrabold text-4xl sm:text-5xl leading-none tabular-nums flex items-center gap-2">
              <IconFlame className={`w-7 h-7 ${streak > 0 ? "text-pen anim-breathe" : "text-faint"}`} />
              {nStreak}
            </p>
            <p className="mt-1.5 font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.16em] text-soft">günlük seri</p>
          </div>
        </div>
      </header>

      {/* Araç çubuğu */}
      <div className="sticky top-14 md:top-0 z-30 -mx-1 px-1 pt-3 pb-2 bg-paper/90 backdrop-blur-sm">
        <div className="flex gap-2 items-center">
          <label className="relative flex-1 max-w-xs">
            <IconSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-faint" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Soru, konu, kaynak ara…"
              className="w-full rounded-xl border border-ink/15 bg-card pl-9 pr-8 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-pen/40 focus:border-pen/60"
            />
            {query && (
              <button
                onClick={() => setQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-faint hover:text-pen"
                aria-label="Aramayı temizle"
              >
                <IconX className="w-3.5 h-3.5" />
              </button>
            )}
          </label>
          <button
            onClick={onAdd}
            className="btn-press hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-pen text-white text-sm font-bold px-4 py-2 shadow-md shadow-pen/25 hover:bg-pen-deep"
          >
            <IconPlus className="w-4 h-4" /> Soru ekle
          </button>
        </div>

        <div className="mt-2.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <div className="flex rounded-xl border-2 border-ink/60 bg-card p-0.5 shrink-0">
            {([
              { key: "all" as const, label: "Tümü" },
              { key: "lgs" as const, label: "LGS" },
              { key: "yks" as const, label: "YKS" },
            ]).map((t) => (
              <button
                key={t.key}
                onClick={() => {
                  setExamFilter(t.key);
                  if (
                    t.key !== "all" &&
                    subjectFilter !== "all" &&
                    !subjectsFor(t.key).some((s) => s.key === subjectFilter)
                  ) {
                    setSubjectFilter("all");
                  }
                }}
                className={`btn-press px-3 py-1.5 rounded-[9px] text-[12px] font-display font-bold whitespace-nowrap transition-colors ${
                  examFilter === t.key
                    ? t.key === "lgs"
                      ? "bg-hl text-ink shadow-sm"
                      : t.key === "yks"
                        ? "bg-pen text-white shadow-sm"
                        : "bg-ink text-paper shadow-sm"
                    : "text-soft hover:text-ink"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div className="flex rounded-xl border border-ink/15 bg-card p-0.5 shrink-0">
            {statusTabs.map((t) => (
              <button
                key={t.key}
                onClick={() => setStatusFilter(t.key)}
                className={`btn-press px-2.5 sm:px-3 py-1.5 rounded-[10px] text-[12px] font-semibold whitespace-nowrap transition-colors ${
                  statusFilter === t.key ? "bg-ink text-paper shadow-sm" : "text-soft hover:text-ink"
                }`}
              >
                {t.label} <span className={`font-mono text-[10px] ${statusFilter === t.key ? "text-hl" : "text-faint"}`}>{t.count}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="mt-2 flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
          <button
            onClick={() => setSubjectFilter("all")}
            className={`btn-press shrink-0 rounded-full px-3 py-1 text-[12px] font-semibold border transition-colors ${
              subjectFilter === "all" ? "bg-ink text-paper border-ink" : "bg-card border-ink/15 text-soft hover:border-ink/40"
            }`}
          >
            Tümü
          </button>
          {subjectsFor(examFilter).filter((s) => (subjectCounts.get(s.key) ?? 0) > 0).map((s) => {
            const active = subjectFilter === s.key;
            return (
              <button
                key={s.key}
                onClick={() => setSubjectFilter(active ? "all" : s.key)}
                className="btn-press shrink-0 rounded-full px-3 py-1 text-[12px] font-semibold border transition-all"
                style={
                  active
                    ? { background: s.color, borderColor: s.color, color: "#fff" }
                    : { background: "var(--color-card)", borderColor: `${s.color}55`, color: s.color }
                }
              >
                {s.label} · {subjectCounts.get(s.key)}
              </button>
            );
          })}
        </div>
      </div>

      {/* İçerik */}
      {questions.length === 0 ? (
        <EmptyNotebook onAdd={onAdd} />
      ) : nothingToShow ? (
        <div className="anim-rise py-16 text-center">
          <p className="font-display font-bold text-2xl">Eşleşen soru yok</p>
          <p className="mt-2 text-soft text-sm">Filtreleri gevşet ya da aramayı temizle.</p>
          <button
            onClick={() => {
              setQuery("");
              setStatusFilter("hepsi");
              setSubjectFilter("all");
              setExamFilter("all");
            }}
            className="btn-press mt-5 rounded-xl border border-ink/20 px-4 py-2 text-sm font-semibold hover:bg-ink/5"
          >
            Filtreleri temizle
          </button>
        </div>
      ) : (
        <div className="mt-2">
          {statusFilter !== "ogrenildi" && filteredPending.length > 0 && (
            <section>
              <SectionTitle
                label={statusFilter === "hepsi" ? "Bekliyor" : statusFilter === "yeni" ? "Yeni eklenenler" : "Tekrar kutusunda"}
                count={filteredPending.length}
                color="var(--color-pen)"
              />
              <div className="space-y-3">
                {filteredPending.map((q, i) => (
                  <QuestionCard
                    key={q.id}
                    q={q}
                    onMaster={handleMaster}
                    onUnmaster={handleUnmaster}
                    onEdit={onEdit}
                    onDelete={handleDelete}
                    onOpenImage={onOpenImage}
                    style={{ animationDelay: `${Math.min(i, 8) * 45}ms` }}
                  />
                ))}
              </div>
            </section>
          )}

          {statusFilter === "hepsi" && filteredMastered.length > 0 && (
            <section className="mt-8">
              <button
                onClick={() => setShowMastered((v) => !v)}
                className="btn-press w-full flex items-center gap-3 group"
              >
                <SectionTitle label="Öğrenilenler" count={filteredMastered.length} color="var(--color-leaf)" />
                <IconChevronDown
                  className={`w-5 h-5 text-soft transition-transform duration-300 ${showMastered ? "rotate-180" : ""}`}
                />
              </button>
              {showMastered && (
                <div className="space-y-3 mt-3">
                  {filteredMastered.map((q, i) => (
                    <QuestionCard
                      key={q.id}
                      q={q}
                      onMaster={handleMaster}
                      onUnmaster={handleUnmaster}
                      onEdit={onEdit}
                      onDelete={handleDelete}
                      onOpenImage={onOpenImage}
                      style={{ animationDelay: `${Math.min(i, 8) * 45}ms` }}
                    />
                  ))}
                </div>
              )}
            </section>
          )}

          {statusFilter === "ogrenildi" && (
            <section className="mt-2">
              <SectionTitle label="Öğrenilenler" count={filteredMastered.length} color="var(--color-leaf)" />
              {filteredMastered.length === 0 ? (
                <p className="text-sm text-soft py-8 text-center">Henüz öğrenildi olarak işaretlediğin soru yok.</p>
              ) : (
                <div className="space-y-3">
                  {filteredMastered.map((q, i) => (
                    <QuestionCard
                      key={q.id}
                      q={q}
                      onMaster={handleMaster}
                      onUnmaster={handleUnmaster}
                      onEdit={onEdit}
                      onDelete={handleDelete}
                      onOpenImage={onOpenImage}
                      style={{ animationDelay: `${Math.min(i, 8) * 45}ms` }}
                    />
                  ))}
                </div>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  );
}

function SectionTitle({ label, count, color }: { label: string; count: number; color: string }) {
  return (
    <span className="inline-flex items-center gap-2.5 mb-3">
      <span className="inline-block w-2.5 h-2.5 rounded-full" style={{ background: color }} />
      <span className="font-mono text-[11px] uppercase tracking-[0.2em] font-semibold text-ink">{label}</span>
      <span className="font-mono text-[11px] text-faint">({count})</span>
    </span>
  );
}

function EmptyNotebook({ onAdd }: { onAdd: () => void }) {
  return (
    <div className="anim-rise py-16 sm:py-24 text-center max-w-sm mx-auto">
      <div className="anim-wiggle inline-block">
        <LogoMark className="w-20 h-20" />
      </div>
      <h2 className="mt-5 font-display font-extrabold text-3xl">Henüz yanlış soru eklemedin</h2>
      <p className="mt-3 text-soft text-sm leading-relaxed">
        Yanlış yaptığın soruları buraya kaydedebilirsin. Denemelerden veya soru bankalarından çıkan yanlışlarını ekle, aktif tekrar moduyla kalıcı olarak öğren.
      </p>
      <button
        onClick={onAdd}
        className="btn-press mt-6 inline-flex items-center gap-2 rounded-xl bg-pen text-white font-bold px-6 py-3 shadow-lg shadow-pen/30 hover:bg-pen-deep"
      >
        <IconPlus className="w-5 h-5" /> İlk yanlışını ekle
      </button>
    </div>
  );
}
