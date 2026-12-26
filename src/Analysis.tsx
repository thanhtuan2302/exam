import { useEffect, useRef, useState } from "react";
import { Sparkles } from "lucide-react";
import { useText, type Phrase } from "./i18n";
import type { Question } from "./store";

const cache = new Map<string, string>();
type Mistake = Question & { wrong: number };
export function Analysis({
  errors,
  total,
}: {
  errors: Mistake[];
  total?: number;
}) {
  const { lang, tr } = useText();
  // Sample across the whole round and leave room for UTF-8 in the 48 KB request.
  const count = Math.min(15, errors.length);
  const sample = Array.from({ length: count }, (_, i) => {
    const q = errors[Math.floor((i * errors.length) / count)];
    return {
      type: q.mode ?? "grammar",
      question: (q.audio || q.prompt).slice(0, 400),
      chosen: q.options[q.wrong].slice(0, 180),
      correct: q.options[q.answer].slice(0, 180),
      hint: q.explanation.slice(0, 180),
    };
  });
  const body = JSON.stringify({
    language: lang,
    scope: total ? "summary" : "single",
    total: total ?? 1,
    incorrect: errors.length,
    errors: sample,
  });
  return (
    <Panel
      key={body}
      body={body}
      title={tr(total ? "AI phân tích kết quả" : "AI giải thích lỗi sai")}
      sample={count < errors.length ? count + " / " + errors.length : ""}
    />
  );
}

function Panel({
  body,
  title,
  sample,
}: {
  body: string;
  title: string;
  sample: string;
}) {
  const { tr } = useText();
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Phrase>();
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);
  async function analyze() {
    if (reply) {
      setReply("");
      return;
    }
    if (request.current) return;
    setError(undefined);
    const saved = cache.get(body);
    if (saved) {
      setReply(saved);
      return;
    }
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    let status = 0;
    const timer = setTimeout(() => controller.abort(), 65000);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        signal: controller.signal,
      });
      status = res.status;
      if (!res.ok || !res.headers.get("content-type")?.startsWith("text/plain"))
        throw Error();
      const text = (await res.text()).trim();
      if (!text) throw Error();
      if (cache.size >= 60) cache.delete(cache.keys().next().value!);
      cache.set(body, text);
      setReply(text);
    } catch {
      setError(
        status === 429
          ? "Trợ lý AI đã đạt giới hạn lượt hỏi. Hãy thử lại sau."
          : status === 503
            ? "Máy chủ chưa cấu hình trợ lý AI."
            : "Chưa nhận được phản hồi từ máy chủ. Vui lòng thử lại.",
      );
    } finally {
      clearTimeout(timer);
      request.current = null;
      setBusy(false);
    }
  }
  return (
    <div className="exam-analysis">
      <button
        type="button"
        onClick={analyze}
        disabled={busy}
        aria-expanded={!!reply}
      >
        <Sparkles size={17} />
        {busy ? tr("Đang phân tích…") : reply ? tr("Ẩn phân tích") : title}
      </button>
      {sample && (
        <small>
          {tr("Mẫu phân tích")} · {sample}
        </small>
      )}
      {error && <p role="alert">{tr(error)}</p>}
      <div aria-live="polite">{reply && <p>{reply}</p>}</div>
    </div>
  );
}
