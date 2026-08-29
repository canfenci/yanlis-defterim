import React, { useMemo, useState } from "react";
import { isDue, subjectOf } from "../types";
import { Store } from "../lib/store";
import {
  IconEye,
  IconCheck,
  IconX,
  IconSparkle,
  IconClock,
  IconNotebook,
  LogoMark,
} from "./icons";

interface Props {
  store: Store;
  onExit: () => void;
  onOpenImage: (src: string, caption: string) => void;
}

export default function ReviewView({ store, onExit, onOpenImage }: Props) {
  const [queueIds] = useState<string[]>(() =>
    store.questions.filter((q) => isDue(q)).sort((a, b) => a.createdAt - b.createdAt).map((q) => q.id)
  );
  const [idx, setIdx] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [mastered, setMastered] = useState(0);
  const [reviewed, setReviewed] = useState(0);

  const total = queueIds.length;
  const current = useMemo(
    () => store.questions.find((q) => q.id === queueIds[idx]),
    [store.questions, queueIds, idx]
  );

  const notDueCount = useMemo(
    () => store.questions.filter((q) => q.status !== "ogrenildi" && !isDue(q)).length,
    [store.questions]
  );

  const done = idx >= total;

  const answer = (kind: "master" | "retry") => {
    if (!current) return;
    if (kind === "master") {
      store.masterQuestion(current.id);
      setMastered((m) => m + 1);
    } else {
      store.retryQuestion(current.id);
    }
    setReviewed((r) => r + 1);
    setRevealed(false);
    setIdx((i) => i + 1);
  };

  /* ---------- Özet ekranı ---------- */
  if (done && total > 0) {
    return (
      <div className="anim-rise max-w-lg mx-auto text-center py-10 sm:py-16">
        <div className="relative inline-block">
          <svg viewBox="0 0 64 64" className="w-24 h-24" fill="none">
            <path
              d="M32 6.5c15 0 25.5 10 25.8 24 .3 14.4-11 26.2-25.6 26.4C17.4 57.1 6.6 45.8 6.4 31.9 6.2 17.9 18 6.9 33 6.4"
              stroke="var(--color-leaf)"
              strokeWidth="4"
              strokeLinecap="round"
              className="draw-ring"
              style={{ strokeDasharray: 170, strokeDashoffset: 170 }}
            />
            <path d="m20 33 8.5 8.5L45 23" stroke="var(--color-leaf)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" className="draw-check" />
          </svg>
        </div>
        <h2 className="mt-6 font-display font-extrabold text-4xl">Tekrar bitti!</h2>
        <p className="mt-3 text-soft leading-relaxed">
          <strong className="text-ink">{reviewed}</strong> soruyu taradın,{" "}
          <strong className="text-leaf">{mastered}</strong> tanesi kalıcı kutuya taşındı.
          {mastered < reviewed && " Kalanlar aralıklı tekrar sırasına girdi."}
        </p>
        <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
          <button
            onClick={onExit}
            className="btn-press inline-flex items-center justify-center gap-2 rounded-xl bg-ink text-paper font-bold px-6 py-3 hover:bg-ink/85"
          >
            <IconNotebook className="w-5 h-5" /> Deftere dön
          </button>
        </div>
      </div>
    );
  }

  /* ---------- Boş durum ---------- */
  if (total === 0) {
    return (
      <div className="anim-rise max-w-lg mx-auto text-center py-10 sm:py-16">
        <div className="anim-wiggle inline-block">
          <LogoMark className="w-20 h-20" />
        </div>
        <h2 className="mt-6 font-display font-extrabold text-4xl">Şimdilik tekrar edilecek soru yok</h2>
        <p className="mt-3 text-soft leading-relaxed">
          {notDueCount > 0
            ? `${notDueCount} soru sonraki günlerde tekrar edilmek üzere planlandı. Vakti geldiğinde burada seni bekliyor olacak.`
            : "Defterinde tekrar sırası gelen bir soru bulunmuyor. Yeni yanlışlar ekledikçe aralıklı tekrar sırası burada listelenecektir."}
        </p>
        <div className="mt-6 inline-flex items-center gap-2 font-mono text-[12px] text-leaf bg-leaf-tint border border-leaf/30 rounded-full px-4 py-2">
          <IconSparkle className="w-4 h-4" /> Seriyi bozmak yok — her gün kontrol et.
        </div>
        <div className="mt-8">
          <button
            onClick={onExit}
            className="btn-press inline-flex items-center gap-2 rounded-xl bg-ink text-paper font-bold px-6 py-3 hover:bg-ink/85"
          >
            <IconNotebook className="w-5 h-5" /> Deftere dön
          </button>
        </div>
      </div>
    );
  }

  /* ---------- Kart destesi ---------- */
  const subj = current ? subjectOf(current.subject) : null;
  const progress = Math.round((idx / total) * 100);

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-pen font-semibold">Tekrar modu</p>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl leading-tight">Sırası gelenler</h1>
        </div>
        <p className="font-mono text-sm text-soft tabular-nums">
          <span className="font-display font-extrabold text-3xl text-ink">{Math.min(idx + 1, total)}</span> / {total}
        </p>
      </div>

      <div className="mt-3 h-2 rounded-full bg-ink/10 overflow-hidden">
        <div
          className="h-full rounded-full bg-pen transition-all duration-500 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* deste */}
      <div className="relative mt-6">
        {total - idx > 2 && (
          <div className="absolute inset-0 translate-y-3 rotate-[1.2deg] rounded-2xl border border-ink/10 bg-card/60" aria-hidden="true" />
        )}
        {total - idx > 1 && (
          <div className="absolute inset-0 translate-y-1.5 -rotate-[0.8deg] rounded-2xl border border-ink/10 bg-card/80" aria-hidden="true" />
        )}

        {current && subj && (
          <article key={current.id} className="anim-card-in relative paper-card rounded-2xl p-5 sm:p-7">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[12px] px-2.5 py-1 rounded-md font-bold text-white" style={{ background: subj.color }}>
                {subj.label}
              </span>
              {current.topic && (
                <span className="font-display font-bold text-[15px]">{current.topic}</span>
              )}
              {current.attempts > 0 && (
                <span className="stamp text-cobalt">
                  <IconClock className="w-3 h-3" /> {current.attempts + 1}. deneme
                </span>
              )}
              {current.source && (
                <span className="ml-auto font-mono text-[11px] text-faint">{current.source}</span>
              )}
            </div>

            {current.image && (
              <button
                onClick={() => onOpenImage(current.image!, `${subj.label} — ${current.topic || "fotoğraflı soru"}`)}
                className="mt-4 block w-full group relative rounded-xl overflow-hidden border border-ink/10 bg-white"
              >
                <img
                  src={current.image}
                  alt="Soru fotoğrafı"
                  className="w-full max-h-80 object-contain transition-transform duration-300 group-hover:scale-[1.02]"
                />
                <span className="absolute bottom-2 right-2 font-mono text-[10px] uppercase tracking-wider bg-ink/75 text-paper rounded-md px-2 py-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  Büyütmek için tıkla
                </span>
              </button>
            )}

            {current.text && (
              <p className="mt-4 font-medium text-[17px] leading-relaxed">{current.text}</p>
            )}

            {!revealed ? (
              <div className="mt-6 rounded-xl border-2 border-dashed border-ink/20 p-6 text-center">
                <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-soft">
                  Önce kâğıtta kendin çöz
                </p>
                <button
                  onClick={() => setRevealed(true)}
                  className="btn-press mt-4 inline-flex items-center gap-2 rounded-xl bg-ink text-paper font-bold px-6 py-3 hover:bg-pen"
                >
                  <IconEye className="w-5 h-5" /> Çözümü göster
                </button>
              </div>
            ) : (
              <div className="anim-rise mt-6">
                <div className="rounded-xl bg-hl/45 border border-hl-deep/25 p-4">
                  <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-hl-deep font-semibold">
                    Doğru yaklaşım
                  </p>
                  <p className="mt-1.5 text-[15px] leading-relaxed text-ink/90">
                    {current.note || "Not eklenmemiş — soruyu kaynağından tekrar çözüp notunu yaz."}
                  </p>
                </div>
                <div className="mt-4 grid sm:grid-cols-2 gap-3">
                  <button
                    onClick={() => answer("retry")}
                    className="btn-press inline-flex items-center justify-center gap-2 rounded-xl border-2 border-pen/50 text-pen font-bold px-4 py-3 hover:bg-pen-tint"
                  >
                    <IconX className="w-5 h-5" /> Hâlâ zorlanıyorum
                  </button>
                  <button
                    onClick={() => answer("master")}
                    className="btn-press inline-flex items-center justify-center gap-2 rounded-xl bg-leaf text-white font-bold px-4 py-3 shadow-md shadow-leaf/25 hover:bg-leaf-deep"
                  >
                    <IconCheck className="w-5 h-5" /> Öğrendim!
                  </button>
                </div>
              </div>
            )}
          </article>
        )}
      </div>

      <div className="mt-6 flex items-center justify-between">
        <p className="font-mono text-[11px] text-faint">
          {notDueCount > 0 ? `${notDueCount} soru ileriki günlere planlı` : "Tüm bekleyenler bu destede"}
        </p>
        <p className="font-mono text-[11px] text-faint">
          Bu oturum: <span className="text-leaf font-semibold">{mastered}</span> öğrenildi ·{" "}
          <span className="text-cobalt font-semibold">{reviewed - mastered}</span> ertelendi
        </p>
      </div>
    </div>
  );
}


