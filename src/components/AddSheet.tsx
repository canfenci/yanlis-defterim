import React, { useEffect, useRef, useState } from "react";
import {
  WrongQuestion,
  REASONS,
  DIFFICULTIES,
  ExamTrack,
  EXAMS,
  subjectsFor,
} from "../types";
import { fileToDataUrl } from "../lib/img";
import { NewQuestion } from "../lib/store";
import { Modal, useToast } from "./ui";
import { IconCamera, IconX, IconTrash, IconCheck } from "./icons";

interface Props {
  open: boolean;
  initial: WrongQuestion | null;
  onClose: () => void;
  onSave: (data: NewQuestion, editId?: string) => void;
}

export default function AddSheet({ open, initial, onClose, onSave }: Props) {
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [subject, setSubject] = useState("");
  const [topic, setTopic] = useState("");
  const [source, setSource] = useState("");
  const [text, setText] = useState("");
  const [image, setImage] = useState<string | null>(null);
  const [reason, setReason] = useState("dikkat");
  const [difficulty, setDifficulty] = useState<1 | 2 | 3>(2);
  const [note, setNote] = useState("");
  const [busyImg, setBusyImg] = useState(false);
  const [errors, setErrors] = useState<{ subject?: boolean; content?: boolean }>({});
  const [dragOver, setDragOver] = useState(false);
  const [exam, setExam] = useState<ExamTrack>(
    () => (localStorage.getItem("yanlis-defteri:exam") as ExamTrack) || "yks"
  );

  useEffect(() => {
    if (open) {
      setExam(
        initial?.exam ?? ((localStorage.getItem("yanlis-defteri:exam") as ExamTrack) || "yks")
      );
      setSubject(initial?.subject ?? "");
      setTopic(initial?.topic ?? "");
      setSource(initial?.source ?? "");
      setText(initial?.text ?? "");
      setImage(initial?.image ?? null);
      setReason(initial?.reason ?? "dikkat");
      setDifficulty(initial?.difficulty ?? 2);
      setNote(initial?.note ?? "");
      setErrors({});
      setBusyImg(false);
    }
  }, [open, initial]);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast("Sadece görsel dosyaları ekleyebilirsin.", { tone: "pen" });
      return;
    }
    setBusyImg(true);
    try {
      const dataUrl = await fileToDataUrl(file);
      setImage(dataUrl);
      setErrors((e) => ({ ...e, content: false }));
    } catch {
      toast("Fotoğraf işlenemedi, tekrar dene.", { tone: "pen" });
    } finally {
      setBusyImg(false);
    }
  };

  const submit = () => {
    const errs = {
      subject: !subject,
      content: !text.trim() && !image,
    };
    setErrors(errs);
    if (errs.subject || errs.content) {
      toast(
        errs.subject
          ? "Önce bir ders seç."
          : "Soru metni yaz ya da fotoğrafını ekle.",
        { tone: "pen" }
      );
      return;
    }
    try {
      localStorage.setItem("yanlis-defteri:exam", exam);
    } catch {
      /* yoksay */
    }
    onSave(
      {
        exam,
        subject,
        topic: topic.trim(),
        source: source.trim(),
        text: text.trim(),
        image: image ?? undefined,
        reason,
        difficulty,
        note: note.trim(),
      },
      initial?.id
    );
  };

  return (
    <Modal open={open} onClose={onClose} wide>
      <div className="sticky top-0 z-10 flex items-center justify-between px-5 py-4 bg-card/95 backdrop-blur border-b border-ink/10">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-pen font-semibold">
            {initial ? "Düzenle" : "Deftere işle"}
          </p>
          <h2 className="font-display font-bold text-xl leading-tight">
            {initial ? "Soruyu güncelle" : "Yeni yanlış soru"}
          </h2>
        </div>
        <button
          onClick={onClose}
          className="btn-press w-9 h-9 rounded-full border border-ink/15 flex items-center justify-center text-soft hover:text-pen hover:border-pen/50"
          aria-label="Kapat"
        >
          <IconX className="w-4.5 h-4.5" />
        </button>
      </div>

      <div className="p-5 space-y-5">
        {/* Fotoğraf */}
        <div>
          <Label text="Soru fotoğrafı" />
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => {
              handleFile(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          {image ? (
            <div className="relative rounded-xl overflow-hidden border border-ink/15 anim-pop">
              <img src={image} alt="Eklenen soru" className="w-full max-h-64 object-contain bg-white" />
              <button
                onClick={() => setImage(null)}
                className="absolute top-2 right-2 btn-press inline-flex items-center gap-1.5 bg-ink/85 text-white text-[12px] font-medium rounded-lg px-2.5 py-1.5 hover:bg-pen"
              >
                <IconTrash className="w-3.5 h-3.5" /> Kaldır
              </button>
            </div>
          ) : (
            <button
              onClick={() => fileRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                handleFile(e.dataTransfer.files?.[0]);
              }}
              className={`w-full rounded-xl border-2 border-dashed px-4 py-7 flex flex-col items-center gap-2 transition-colors btn-press ${
                dragOver
                  ? "border-pen bg-pen-tint"
                  : errors.content
                    ? "border-pen/60 bg-pen-tint/50 anim-shake"
                    : "border-ink/20 hover:border-pen/50 hover:bg-pen-tint/40"
              }`}
            >
              {busyImg ? (
                <span className="w-7 h-7 rounded-full border-[3px] border-pen/30 border-t-pen animate-spin" />
              ) : (
                <IconCamera className="w-7 h-7 text-pen" />
              )}
              <span className="font-display font-semibold text-[15px]">
                {busyImg ? "Fotoğraf işleniyor…" : "Fotoğraf çek ya da sürükle"}
              </span>
              <span className="text-[12px] text-faint">
                Soru kitabını, denemeyi veya defteri çek — otomatik küçültülür
              </span>
            </button>
          )}
        </div>

        {/* Soru metni */}
        <div>
          <Label text="Soru metni (fotoğraf yoksa zorunlu)" />
          <textarea
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setErrors((er) => ({ ...er, content: false }));
            }}
            rows={2}
            placeholder="Örn: f(x) = x² + (m−4)x + 5 parabolünün tepe noktası…"
            className={`w-full rounded-xl border bg-white/70 px-3.5 py-2.5 text-sm resize-y focus:outline-none focus:ring-2 focus:ring-pen/40 focus:border-pen/60 transition-shadow ${
              errors.content ? "border-pen/70 anim-shake" : "border-ink/15"
            }`}
          />
        </div>

        {/* Sınav */}
        <div>
          <Label text="Sınav" />
          <div className="inline-flex rounded-xl border border-ink/15 overflow-hidden bg-white/60">
            {EXAMS.map((x, i) => {
              const active = exam === x.key;
              return (
                <button
                  key={x.key}
                  onClick={() => {
                    setExam(x.key);
                    const stillValid = subjectsFor(x.key).some((s) => s.key === subject);
                    if (!stillValid) setSubject("");
                  }}
                  className={`btn-press px-4 py-2 text-[13px] font-semibold transition-colors text-left ${
                    i > 0 ? "border-l border-ink/10" : ""
                  } ${active ? "bg-ink text-paper" : "text-soft hover:bg-ink/5"}`}
                >
                  <span className="font-display font-bold text-[15px]">{x.label}</span>
                  <span className={`ml-1.5 font-mono text-[10px] uppercase tracking-wider ${active ? "text-paper/60" : "text-faint"}`}>
                    {x.hint}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Ders */}
        <div>
          <Label text="Ders" error={errors.subject} />
          <div className={`grid grid-cols-3 gap-2 ${errors.subject ? "anim-shake" : ""}`}>
            {subjectsFor(exam).map((s) => {
              const active = subject === s.key;
              return (
                <button
                  key={s.key}
                  onClick={() => {
                    setSubject(s.key);
                    setErrors((e) => ({ ...e, subject: false }));
                  }}
                  className={`btn-press rounded-lg px-2 py-2 text-[13px] font-semibold border transition-all ${
                    active ? "text-white shadow-md scale-[1.02]" : "bg-white/60 border-ink/15 text-ink hover:border-ink/40"
                  }`}
                  style={active ? { background: s.color, borderColor: s.color } : undefined}
                >
                  {s.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Konu + Kaynak */}
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <Label text="Konu" />
            <input
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Örn: Parabol, Osmoz…"
              className="w-full rounded-xl border border-ink/15 bg-white/70 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-pen/40 focus:border-pen/60"
            />
          </div>
          <div>
            <Label text="Kaynak / deneme" />
            <input
              value={source}
              onChange={(e) => setSource(e.target.value)}
              placeholder="Örn: TYT Deneme 4"
              className="w-full rounded-xl border border-ink/15 bg-white/70 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-pen/40 focus:border-pen/60"
            />
          </div>
        </div>

        {/* Neden */}
        <div>
          <Label text="Neden yanlış yaptın?" />
          <div className="flex flex-wrap gap-2">
            {REASONS.map((r) => {
              const active = reason === r.key;
              return (
                <button
                  key={r.key}
                  onClick={() => setReason(r.key)}
                  className={`btn-press text-[13px] rounded-lg px-3 py-1.5 border font-medium transition-all ${
                    active
                      ? "hl-chip border-hl-deep/50 text-ink -rotate-1 shadow-sm"
                      : "bg-white/60 border-ink/15 text-soft hover:border-ink/40"
                  }`}
                >
                  {r.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Zorluk */}
        <div>
          <Label text="Zorluk" />
          <div className="inline-flex rounded-xl border border-ink/15 overflow-hidden bg-white/60">
            {DIFFICULTIES.map((d, i) => (
              <button
                key={d.value}
                onClick={() => setDifficulty(d.value)}
                className={`btn-press px-4 py-2 text-[13px] font-semibold transition-colors ${
                  i > 0 ? "border-l border-ink/10" : ""
                } ${
                  difficulty === d.value
                    ? d.value === 3
                      ? "bg-pen text-white"
                      : d.value === 2
                        ? "bg-ink text-paper"
                        : "bg-leaf text-white"
                    : "text-soft hover:bg-ink/5"
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>

        {/* Çözüm notu */}
        <div>
          <Label text="Doğru çözüm / notun" />
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={3}
            placeholder="Doğru yaklaşım ne? Hangi adımı unutma? Tekrarda göreceğin not…"
            className="w-full rounded-xl border border-ink/15 bg-white/70 px-3.5 py-2.5 text-sm resize-y focus:outline-none focus:ring-2 focus:ring-leaf/40 focus:border-leaf/60"
          />
        </div>
      </div>

      <div className="sticky bottom-0 flex items-center gap-3 px-5 py-4 bg-card/95 backdrop-blur border-t border-ink/10">
        <p className="hidden sm:block text-[12px] text-faint font-mono">
          İpucu: nedeni dürüstçe işaretle — istatistik seni tanıyacak.
        </p>
        <div className="ml-auto flex gap-2">
          <button
            onClick={onClose}
            className="btn-press rounded-xl px-4 py-2.5 text-sm font-semibold border border-ink/15 text-soft hover:text-ink"
          >
            Vazgeç
          </button>
          <button
            onClick={submit}
            className="btn-press inline-flex items-center gap-2 rounded-xl bg-pen text-white px-5 py-2.5 text-sm font-bold shadow-md shadow-pen/30 hover:bg-pen-deep"
          >
            <IconCheck className="w-4.5 h-4.5" />
            {initial ? "Kaydet" : "Deftere ekle"}
          </button>
        </div>
      </div>
    </Modal>
  );
}

function Label({ text, error }: { text: string; error?: boolean }) {
  return (
    <p
      className={`font-mono text-[11px] uppercase tracking-[0.14em] mb-1.5 font-semibold ${
        error ? "text-pen" : "text-soft"
      }`}
    >
      {text}
    </p>
  );
}
