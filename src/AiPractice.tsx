import { useEffect, useRef, useState } from "react";
import { Sparkles } from "lucide-react";
import { useText, type Phrase } from "./i18n";
import { catalog, useLearning } from "./learning";
import { shuffled } from "./questions";
import type { Round } from "./store";

type Item = {
  word: string;
  sentence: string;
  distractors: string[];
  explanation: string;
};
export function AiPractice({
  deck,
  known,
  start,
}: {
  deck: string;
  known: Set<string>;
  start: (r: Round) => void;
}) {
  const { lang, tr } = useText();
  const [busy, setBusy] = useState(false);
  const [error, report] = useState<Phrase>();
  const active = useRef<AbortController | null>(null);
  const reviews = useLearning((s) => s.data.reviews);
  const pool = catalog.filter((x) => x.deck === deck && !known.has(x.word));
  const title = tr("Tạo đề từ chưa thuộc");
  function cancel() {
    active.current?.abort();
    active.current = null;
    setBusy(false);
  }
  useEffect(() => {
    cancel();
    report(undefined);
    return () => active.current?.abort();
  }, [lang, known, deck]);
  async function generate() {
    if (active.current) return;
    const targets = shuffled(pool)
      .sort((a, b) => (reviews[a.id]?.step ?? 0) - (reviews[b.id]?.step ?? 0))
      .slice(0, 5);
    const request = new AbortController();
    active.current = request;
    const timer = setTimeout(() => request.abort(), 65000);
    setBusy(true);
    report(undefined);
    let status = 0;
    try {
      const res = await fetch("/api/practice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ language: lang, ids: targets.map((x) => x.id) }),
        signal: request.signal,
      });
      status = res.status;
      if (!res.ok) throw Error();
      const data: Item[] = await res.json();
      if (!Array.isArray(data) || data.length !== targets.length) throw Error();
      const questions = data.map(
        ({ word, sentence, distractors, explanation }, i) => {
          if (word !== targets[i].word) throw Error();
          const options: string[] = shuffled([word, ...distractors]);
          return {
            wordId: targets[i].id,
            mode: "cloze" as const,
            prompt: sentence,
            options,
            answer: options.indexOf(word),
            explanation,
          };
        },
      );
      if (
        active.current === request &&
        !document.querySelector('[role="dialog"]')
      )
        start({ title, questions });
    } catch {
      if (active.current === request)
        report(
          status === 429
            ? "Trợ lý đã đạt giới hạn lượt hỏi. Hãy thử lại sau."
            : status === 503
              ? "Máy chủ chưa cấu hình trợ lý."
              : "Chưa tạo được đề. Vui lòng thử lại.",
        );
    } finally {
      clearTimeout(timer);
      if (active.current === request) {
        active.current = null;
        setBusy(false);
      }
    }
  }
  return (
    <div className="ai-practice">
      {pool.length ? (
        <button onClick={busy ? cancel : generate}>
          <Sparkles size={18} />
          {busy
            ? tr("Đang tạo đề…") + " · " + tr("Hủy tạo đề")
            : title + " · " + Math.min(pool.length, 5)}
        </button>
      ) : (
        <small>{tr("Bạn đã thuộc hết từ trong bộ này.")}</small>
      )}
      {error && <p role="alert">{tr(error)}</p>}
    </div>
  );
}
