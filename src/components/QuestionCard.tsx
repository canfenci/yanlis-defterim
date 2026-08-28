import { WrongQuestion, subjectOf, reasonOf, fmtDate } from "../types";
import {
  IconCheck,
  IconPencil,
  IconTrash,
  IconUndo,
  IconClock,
  IconCamera,
} from "./icons";

interface Props {
  q: WrongQuestion;
  onMaster: (id: string) => void;
  onUnmaster: (id: string) => void;
  onEdit: (q: WrongQuestion) => void;
  onDelete: (q: WrongQuestion) => void;
  onOpenImage: (src: string, caption: string) => void;
  style?: React.CSSProperties;
}

export default function QuestionCard({
  q,
  onMaster,
  onUnmaster,
  onEdit,
  onDelete,
  onOpenImage,
  style,
}: Props) {
  const subj = subjectOf(q.subject);
  const mastered = q.status === "ogrenildi";

  return (
    <article
      className={`paper-card relative overflow-hidden rounded-xl p-4 pl-5 anim-rise ${
        mastered ? "opacity-85" : ""
      }`}
      style={style}
    >
      <span
        className="absolute left-0 top-0 bottom-0 w-[5px]"
        style={{ background: subj.color }}
        aria-hidden="true"
      />

      <div className="flex gap-4">
        {q.image && (
          <button
            onClick={() => onOpenImage(q.image!, `${subj.label} — ${q.topic || "fotoğraflı soru"}`)}
            className="group/thumb relative shrink-0 w-20 h-20 sm:w-24 sm:h-24 rounded-lg overflow-hidden border border-ink/10 bg-paper"
            aria-label="Fotoğrafı büyüt"
          >
            <img
              src={q.image}
              alt={`${subj.label} sorusu`}
              loading="lazy"
              className="w-full h-full object-cover transition-transform duration-300 group-hover/thumb:scale-110"
            />
            <span className="absolute inset-0 flex items-center justify-center bg-ink/0 group-hover/thumb:bg-ink/30 transition-colors">
              <IconCamera className="w-5 h-5 text-white opacity-0 group-hover/thumb:opacity-100 transition-opacity" />
            </span>
          </button>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 flex-wrap min-w-0">
              <span
                className="inline-block w-2 h-2 rounded-full shrink-0"
                style={{ background: subj.color }}
              />
              <h3
                className={`font-display font-bold text-[15px] leading-snug truncate ${
                  mastered ? "line-through decoration-leaf/60 decoration-2" : ""
                }`}
              >
                {q.topic || subj.label}
              </h3>
              <span
                className={`stamp ${
                  mastered ? "text-leaf" : q.status === "tekrar" ? "text-cobalt" : "text-pen"
                }`}
              >
                {mastered && <IconCheck className="w-3 h-3" />}
                {mastered ? "Öğrenildi" : q.status === "tekrar" ? "Tekrarda" : "Yeni"}
              </span>
            </div>
            <span className="font-mono text-[11px] text-faint whitespace-nowrap flex items-center gap-1">
              <IconClock className="w-3.5 h-3.5" />
              {fmtDate(q.createdAt)}
            </span>
          </div>

          {q.text && (
            <p className="mt-1.5 text-sm text-soft leading-relaxed line-clamp-2">{q.text}</p>
          )}

          <div className="mt-3 flex items-center gap-2 flex-wrap">
            <span className="text-[11px] px-2 py-0.5 rounded font-semibold" style={{ color: subj.color, background: `${subj.color}1a`, border: `1px solid ${subj.color}40` }}>
              {subj.label}
            </span>
            <span
              className={`font-mono text-[10px] font-bold tracking-[0.12em] px-1.5 py-0.5 rounded border ${
                q.exam === "lgs"
                  ? "border-ink/50 text-ink bg-hl/60"
                  : "border-ink/25 text-soft bg-white/60"
              }`}
              title={q.exam === "lgs" ? "LGS sorusu" : "YKS sorusu"}
            >
              {q.exam === "lgs" ? "LGS" : "YKS"}
            </span>
            <span className="hl-chip text-[11px] px-2 py-0.5 rounded font-medium text-ink/80 -rotate-1">
              {reasonOf(q.reason)}
            </span>
            {q.source && (
              <span className="font-mono text-[11px] text-faint truncate max-w-[160px]">
                {q.source}
              </span>
            )}
            <span className="ml-auto inline-flex items-center gap-1" title={`Zorluk: ${q.difficulty}/3`}>
              {[1, 2, 3].map((i) => (
                <span
                  key={i}
                  className={`w-1.5 h-1.5 rounded-full ${
                    i <= q.difficulty ? (q.difficulty === 3 ? "bg-pen" : "bg-ink/50") : "bg-ink/15"
                  }`}
                />
              ))}
            </span>
          </div>

          <div className="mt-3 pt-3 border-t border-dashed border-ink/10 flex items-center gap-2">
            {mastered ? (
              <button
                onClick={() => onUnmaster(q.id)}
                className="btn-press inline-flex items-center gap-1.5 text-[13px] font-semibold text-cobalt border border-cobalt/40 rounded-lg px-3 py-1.5 hover:bg-cobalt-tint"
              >
                <IconUndo className="w-4 h-4" /> Tekrar kutusuna al
              </button>
            ) : (
              <button
                onClick={() => onMaster(q.id)}
                className="btn-press inline-flex items-center gap-1.5 text-[13px] font-semibold text-white bg-leaf rounded-lg px-3.5 py-1.5 shadow-sm hover:bg-leaf-deep"
              >
                <IconCheck className="w-4 h-4" /> Öğrendim
              </button>
            )}
            {q.attempts > 0 && (
              <span className="font-mono text-[11px] text-faint">{q.attempts} tekrar</span>
            )}
            <span className="ml-auto inline-flex gap-1">
              <button
                onClick={() => onEdit(q)}
                className="btn-press w-8 h-8 rounded-lg flex items-center justify-center text-soft hover:bg-ink/5 hover:text-ink"
                aria-label="Düzenle"
              >
                <IconPencil className="w-4 h-4" />
              </button>
              <button
                onClick={() => onDelete(q)}
                className="btn-press w-8 h-8 rounded-lg flex items-center justify-center text-soft hover:bg-pen-tint hover:text-pen"
                aria-label="Sil"
              >
                <IconTrash className="w-4 h-4" />
              </button>
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}
