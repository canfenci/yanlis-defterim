import React, { useEffect, useMemo, useState } from "react";
import {
  REASONS,
  SUBJECTS,
  ExamTrack,
  subjectOf,
  calcStreak,
  startOfDay,
  dayKey,
} from "../types";
import { Store } from "../lib/store";
import { Ring, Reveal, useCountUp, Modal, useToast } from "./ui";
import { IconFlame, IconTarget, IconTrash, IconSparkle } from "./icons";

interface Props {
  store: Store;
  onOpenBackup?: () => void;
}

export default function StatsView({ store, onOpenBackup }: Props) {
  const toast = useToast();
  const { questions } = store;
  const [mounted, setMounted] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 60);
    return () => clearTimeout(t);
  }, []);

  const total = questions.length;
  const mastered = questions.filter((q) => q.status === "ogrenildi").length;
  const tekrar = questions.filter((q) => q.status === "tekrar").length;
  const yeni = questions.filter((q) => q.status === "yeni").length;
  const streak = calcStreak(questions);
  const pct = total === 0 ? 0 : mastered / total;

  const pctAnim = useCountUp(Math.round(pct * 100), 1100);
  const totalAnim = useCountUp(total);
  const masteredAnim = useCountUp(mastered);

  const byTrack = useMemo(() => {
    const countMap = new Map<string, number>();
    for (const q of questions) countMap.set(q.subject, (countMap.get(q.subject) ?? 0) + 1);
    return (["lgs", "yks"] as ExamTrack[]).map((track) => {
      const rows = SUBJECTS.filter((s) => s.exams.includes(track))
        .map((def) => ({ def, count: countMap.get(def.key) ?? 0 }))
        .filter((r) => r.count > 0)
        .sort((a, b) => b.count - a.count);
      return { track, rows, total: rows.reduce((a, r) => a + r.count, 0) };
    });
  }, [questions]);

  const byReason = useMemo(() => {
    const map = new Map<string, number>();
    for (const q of questions) map.set(q.reason, (map.get(q.reason) ?? 0) + 1);
    return REASONS.map((r) => ({ ...r, count: map.get(r.key) ?? 0 }))
      .filter((r) => r.count > 0)
      .sort((a, b) => b.count - a.count);
  }, [questions]);
  const maxReason = Math.max(1, ...byReason.map((r) => r.count));

  const week = useMemo(() => {
    const days: { label: string; count: number; isToday: boolean; full: string }[] = [];
    const fmtDay = new Intl.DateTimeFormat("tr-TR", { weekday: "short" });
    const fmtFull = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long" });
    for (let i = 6; i >= 0; i--) {
      const ts = startOfDay(Date.now()) - i * 86_400_000;
      const key = dayKey(ts);
      const count = questions.filter((q) => dayKey(q.createdAt) === key).length;
      days.push({
        label: fmtDay.format(ts),
        full: fmtFull.format(ts),
        count,
        isToday: i === 0,
      });
    }
    return days;
  }, [questions]);
  const maxWeek = Math.max(1, ...week.map((d) => d.count));
  const weekTotal = week.reduce((a, d) => a + d.count, 0);

  const topTopics = useMemo(() => {
    const map = new Map<string, { label: string; subject: string; count: number }>();
    for (const q of questions) {
      const label = q.topic || subjectOf(q.subject).label;
      const cur = map.get(label) ?? { label, subject: q.subject, count: 0 };
      cur.count += 1;
      map.set(label, cur);
    }
    return [...map.values()].sort((a, b) => b.count - a.count).slice(0, 5);
  }, [questions]);

  if (total === 0) {
    return (
      <div className="anim-rise max-w-md mx-auto text-center py-16">
        <IconTarget className="w-14 h-14 mx-auto text-faint" />
        <h2 className="mt-5 font-display font-extrabold text-3xl">Henüz istatistik verisi yok</h2>
        <p className="mt-3 text-soft leading-relaxed text-sm">
          Yanlış sorularını kaydettikçe ders dağılımın, hata nedenlerin ve haftalık çalışma grafiğin burada görüntülenecektir.
        </p>
      </div>
    );
  }

  return (
    <div>
      <header className="anim-rise">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-soft">Durum raporu</p>
        <h1 className="mt-1 font-display font-extrabold text-[clamp(1.8rem,5vw,2.8rem)] leading-tight">
          Defterinin röntgeni
        </h1>
      </header>

      <div className="mt-6 grid lg:grid-cols-5 gap-4">
        {/* Öğrenme halkası */}
        <Reveal className="lg:col-span-2">
          <div className="paper-card rounded-2xl p-6 h-full flex flex-col">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-soft font-semibold">Kalıcı öğrenme</p>
            <div className="mt-5 flex items-center gap-6">
              <Ring value={pct} size={150} stroke={13}>
                <p className="font-display font-extrabold text-4xl tabular-nums">%{pctAnim}</p>
                <p className="font-mono text-[10px] uppercase tracking-widest text-faint mt-1">öğrenildi</p>
              </Ring>
              <div className="space-y-3 flex-1 min-w-0">
                <MiniStat label="Toplam yanlış" value={totalAnim} color="var(--color-ink)" />
                <MiniStat label="Öğrenildi" value={masteredAnim} color="var(--color-leaf)" />
                <MiniStat label="Tekrarda" value={tekrar} color="var(--color-cobalt)" />
                <MiniStat label="Yeni" value={yeni} color="var(--color-pen)" />
              </div>
            </div>
            <div className="mt-auto pt-5 flex items-center gap-3 rounded-xl bg-pen-tint border border-pen/20 px-4 py-3">
              <IconFlame className={`w-6 h-6 shrink-0 ${streak > 0 ? "text-pen anim-breathe" : "text-faint"}`} />
              <p className="text-[13px] leading-snug">
                <strong className="font-display text-lg">{streak} gün</strong>{" "}
                <span className="text-soft">tekrar serin var. Hedef: zinciri kırma.</span>
              </p>
            </div>
          </div>
        </Reveal>

        {/* Derse göre — LGS + YKS */}
        <Reveal delay={90} className="lg:col-span-3">
          <div className="paper-card rounded-2xl p-6 h-full">
            <div className="flex items-baseline justify-between">
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-soft font-semibold">
                Derse göre yanlışlar
              </p>
              <p className="font-mono text-[11px] text-faint">en çok → en az</p>
            </div>
            <div className="mt-5 grid sm:grid-cols-2 gap-x-8 gap-y-7">
              {byTrack.map(({ track, rows, total: trackTotal }) => {
                const meta =
                  track === "lgs"
                    ? { label: "LGS", hint: "8. sınıf", cls: "text-ink bg-hl/70 border-hl-deep/40" }
                    : { label: "YKS", hint: "TYT · AYT", cls: "text-pen bg-pen-tint border-pen/30" };
                const max = Math.max(1, ...rows.map((r) => r.count));
                return (
                  <div key={track}>
                    <div className="flex items-center gap-2 mb-3.5">
                      <span className={`font-display font-extrabold text-[13px] px-2 py-0.5 rounded-md border ${meta.cls}`}>
                        {meta.label}
                      </span>
                      <span className="font-mono text-[10px] uppercase tracking-wider text-faint">{meta.hint}</span>
                      <span className="ml-auto font-mono text-[11px] text-faint">{trackTotal} soru</span>
                    </div>
                    {rows.length === 0 ? (
                      <p className="text-[12px] text-faint border border-dashed border-ink/15 rounded-lg px-3 py-5 text-center">
                        Bu sınavdan henüz yanlış işlenmedi.
                      </p>
                    ) : (
                      <div className="space-y-3.5">
                        {rows.map((s, i) => (
                          <div key={s.def.key}>
                            <div className="flex items-baseline justify-between mb-1">
                              <span className="text-[13px] font-semibold flex items-center gap-2">
                                <span className="inline-block w-2 h-2 rounded-full" style={{ background: s.def.color }} />
                                {s.def.label}
                                {i === 0 && (
                                  <span className="stamp text-pen" style={{ fontSize: 9 }}>zayıf halka</span>
                                )}
                              </span>
                              <span className="font-display font-extrabold text-base tabular-nums">{s.count}</span>
                            </div>
                            <div className="h-2.5 rounded-full bg-ink/8 overflow-hidden">
                              <div
                                className="h-full rounded-full"
                                style={{
                                  width: mounted ? `${(s.count / max) * 100}%` : "0%",
                                  background: s.def.color,
                                  transition: `width .9s cubic-bezier(.22,1,.36,1) ${i * 70}ms`,
                                }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </Reveal>

        {/* Yanlış nedenleri */}
        <Reveal className="lg:col-span-2">
          <div className="paper-card rounded-2xl p-6 h-full">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-soft font-semibold">
              Neden yanlış yapıyorsun?
            </p>
            <div className="mt-5 space-y-3.5">
              {byReason.map((r, i) => (
                <div key={r.key}>
                  <div className="flex justify-between text-[13px] mb-1">
                    <span className="font-medium">{r.label}</span>
                    <span className="font-mono text-faint">{r.count}</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-ink/8 overflow-hidden">
                    <div
                      className="h-full rounded-full hl-chip border border-hl-deep/30"
                      style={{
                        width: mounted ? `${(r.count / maxReason) * 100}%` : "0%",
                        transition: `width .9s cubic-bezier(.22,1,.36,1) ${i * 70}ms`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
            {byReason[0] && (
              <p className="mt-5 text-[13px] text-soft leading-relaxed border-t border-dashed border-ink/15 pt-4">
                <IconSparkle className="w-4 h-4 inline text-hl-deep mr-1.5 -mt-0.5" />
                En sık nedenin <strong className="text-ink">{byReason[0].label.toLocaleLowerCase("tr")}</strong>.
                Tekrar modunda çözümünü yazmadan geçme — not yazmak bu nedeni yarıya indirir.
              </p>
            )}
          </div>
        </Reveal>

        {/* Son 7 gün */}
        <Reveal delay={90} className="lg:col-span-3">
          <div className="paper-card rounded-2xl p-6 h-full">
            <div className="flex items-baseline justify-between">
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-soft font-semibold">
                Son 7 günde eklenen yanlışlar
              </p>
              <p className="font-mono text-[11px] text-faint">
                toplam <span className="font-display font-bold text-base text-ink">{weekTotal}</span>
              </p>
            </div>
            <div className="mt-6 flex items-end gap-2 sm:gap-3 h-36">
              {week.map((d, i) => (
                <div key={i} className="flex-1 flex flex-col items-center gap-1.5 group" title={`${d.full}: ${d.count} yanlış`}>
                  <span
                    className={`font-mono text-[11px] tabular-nums transition-colors ${
                      d.count > 0 ? (d.isToday ? "text-pen font-semibold" : "text-soft") : "text-transparent group-hover:text-faint"
                    }`}
                  >
                    {d.count || "·"}
                  </span>
                  <div className="w-full flex items-end h-24 rounded-lg bg-ink/5">
                    <div
                      className={`w-full rounded-lg ${d.isToday ? "bg-pen" : "bg-ink/30 group-hover:bg-ink/45"} transition-all`}
                      style={{
                        height: mounted ? `${Math.max(d.count > 0 ? 12 : 4, (d.count / maxWeek) * 100)}%` : "4%",
                        transition: `height .8s cubic-bezier(.22,1,.36,1) ${i * 60}ms, background-color .2s`,
                      }}
                    />
                  </div>
                  <span className={`font-mono text-[10px] uppercase ${d.isToday ? "text-pen font-bold" : "text-faint"}`}>
                    {d.label}
                  </span>
                </div>
              ))}
            </div>
            <p className="mt-4 text-[12px] text-faint font-mono">
              Deneme günleri zirve yapar — sorun değil, marifet onları eritmekte.
            </p>
          </div>
        </Reveal>
      </div>

      {/* En çok yanlışlanan konular */}
      <Reveal delay={60}>
        <div className="paper-card rounded-2xl p-6 mt-4">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-soft font-semibold">
            Kara listen — en çok yanlışlanan konular
          </p>
          <ol className="mt-4 grid sm:grid-cols-2 gap-x-8 gap-y-2.5">
            {topTopics.map((t, i) => {
              const subj = subjectOf(t.subject);
              return (
                <li key={t.label} className="flex items-center gap-3 py-1.5 border-b border-dashed border-ink/10">
                  <span className={`font-display font-extrabold text-xl w-8 ${i === 0 ? "text-pen" : "text-ink/30"}`}>
                    {i + 1}
                  </span>
                  <span className="inline-block w-2 h-2 rounded-full shrink-0" style={{ background: subj.color }} />
                  <span className="font-semibold text-[14px] truncate flex-1">{t.label}</span>
                  <span className="font-mono text-[12px] text-faint">{t.count}×</span>
                </li>
              );
            })}
          </ol>
        </div>
      </Reveal>

      {/* Veri yönetimi */}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
        <p className="font-mono text-[11px] text-faint">
          Verilerin bu cihazda saklanır (IndexedDB) • Çevrimdışı çalışır
        </p>
        <div className="flex items-center gap-2">
          {onOpenBackup && (
            <button
              onClick={onOpenBackup}
              className="btn-press inline-flex items-center gap-1.5 text-[12px] font-semibold text-ink border border-ink/15 rounded-lg px-3 py-1.5 hover:border-ink/40 bg-card"
            >
              Yedekle / Geri Yükle
            </button>
          )}
          <button
            onClick={() => setConfirmClear(true)}
            className="btn-press inline-flex items-center gap-1.5 text-[12px] font-semibold text-soft border border-ink/15 rounded-lg px-3 py-1.5 hover:text-pen hover:border-pen/50"
          >
            <IconTrash className="w-3.5 h-3.5" /> Tüm veriyi sıfırla
          </button>
        </div>
      </div>

      <Modal open={confirmClear} onClose={() => setConfirmClear(false)}>
        <div className="p-6">
          <h3 className="font-display font-extrabold text-2xl">Emin misin?</h3>
          <p className="mt-2 text-sm text-soft leading-relaxed">
            Defterdeki <strong className="text-ink">{total} soru</strong> ve tüm istatistikler bu cihazdan
            kalıcı olarak silinecek. Bu işlem geri alınamaz.
          </p>
          <div className="mt-6 flex justify-end gap-2">
            <button
              onClick={() => setConfirmClear(false)}
              className="btn-press rounded-xl border border-ink/15 px-4 py-2.5 text-sm font-semibold text-soft"
            >
              Vazgeç
            </button>
            <button
              onClick={() => {
                store.clearAll();
                setConfirmClear(false);
                toast("Defter sıfırlandı. Temiz sayfa!", { tone: "pen" });
              }}
              className="btn-press rounded-xl bg-pen text-white px-4 py-2.5 text-sm font-bold hover:bg-pen-deep"
            >
              Evet, hepsini sil
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

function MiniStat({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <span className="text-[12px] text-soft">{label}</span>
      <span className="font-display font-extrabold text-xl tabular-nums" style={{ color }}>
        {value}
      </span>
    </div>
  );
}
