import { useText, type Phrase } from "./i18n";
import { useEffect, useState, useRef } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Sparkles, X, Send, Trash2, Square } from "lucide-react";
import { useTutor } from "./store";
type Suggestion =
  | "Luyện phỏng vấn bằng tiếng Anh"
  | "Đố mình một câu TOEIC"
  | "Giải thích chi tiết"
  | "Cho thêm ví dụ";
type Message = {
  role: "user" | "model";
  text: string;
  topic?: string;
  suggestion?: Suggestion;
};
export function Tutor() {
  const { lang, tr } = useText();
  const { open, topic, close } = useTutor();
  const [messages, update] = useState<Message[]>([]),
    [input, type] = useState(""),
    [busy, setBusy] = useState(false),
    [error, report] = useState<Phrase | "">("");
  const controller = useRef<AbortController | null>(null),
    end = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (open) end.current?.scrollIntoView();
  }, [messages, open]);
  function cancel() {
    controller.current?.abort();
    controller.current = null;
    setBusy(false);
    const last = messages.at(-1);
    if (last?.role === "user") {
      update(messages.slice(0, -1));
      if (!last.suggestion) type(last.text);
    }
  }
  function clear() {
    controller.current?.abort();
    controller.current = null;
    setBusy(false);
    update([]);
    report("");
    type("");
  }
  async function send(text: string, suggestion?: Suggestion) {
    if (!text.trim() || busy) return;
    const request = new AbortController();
    controller.current = request;
    const next: Message[] = [
      ...messages,
      { role: "user", text: text.trim(), topic, suggestion },
    ];
    setBusy(true);
    report("");
    type("");
    update(next);
    const timer = setTimeout(() => request.abort(), 90000);
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: request.signal,
        body: JSON.stringify({
          language: lang,
          messages: next.slice(-11).map((m) => ({
            role: m.role,
            text: (
              (m.topic
                ? tr("Bài học") + ": " + m.topic.slice(0, 650) + "\n"
                : "") + m.text
            ).slice(0, m.role === "user" ? 2200 : 3500),
          })),
        }),
      });
      if (controller.current !== request) return;
      if (!response.ok || !response.body) throw { status: response.status };
      const reader = response.body
        .pipeThrough(new TextDecoderStream())
        .getReader();
      let reply = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (controller.current !== request) return;
        reply += value;
        update([...next, { role: "model", text: reply }]);
      }
      if (!reply) throw new Error();
    } catch (e) {
      if (controller.current !== request) return;
      const status = (e as { status?: number }).status;
      report(
        status === 429
          ? "Trợ lý AI đã đạt giới hạn lượt hỏi. Hãy thử lại sau."
          : status === 503
            ? "Máy chủ chưa cấu hình trợ lý AI."
            : "Chưa nhận được phản hồi từ máy chủ. Vui lòng thử lại.",
      );
      update(messages);
      if (!suggestion) type(text);
    } finally {
      clearTimeout(timer);
      if (controller.current === request) {
        controller.current = null;
        setBusy(false);
      }
    }
  }
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(v) => {
        if (!v) {
          close();
        }
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="shade tutor" />
        <Dialog.Content
          className="modal panel chat"
          aria-describedby={undefined}
        >
          <div className="row">
            <Dialog.Title className="flex items-center gap-2">
              <Sparkles />
              {tr("Trợ lý AI")}
            </Dialog.Title>
            <div className="flex gap-1">
              <button aria-label={tr("Xóa trò chuyện")} onClick={clear}>
                <Trash2 />
              </button>
              <Dialog.Close aria-label={tr("Đóng trợ lý")}>
                <X />
              </Dialog.Close>
            </div>
          </div>
          {topic && <div className="context">{topic}</div>}
          <div
            className={messages.length ? "history" : "history greeting"}
            aria-live="polite"
          >
            {!messages.length && (
              <section>
                <h3>{tr("Bạn muốn luyện gì hôm nay?")}</h3>
                <p>
                  {tr(
                    "Tin nhắn và bài học liên quan sẽ được gửi đến dịch vụ AI.",
                  )}
                </p>
              </section>
            )}
            {messages.map((m, i) => (
              <div key={i} className={m.role}>
                {m.topic && <small>{m.topic}</small>}
                {m.suggestion ? tr(m.suggestion) : m.text}
              </div>
            ))}
            {busy && <p>{tr("Đang trả lời…")}</p>}
            <span ref={end} />
          </div>
          {error && <p role="alert">{tr(error)}</p>}
          {(topic || !messages.length) && !busy && (
            <div className="flex gap-2 flex-wrap">
              {(topic
                ? (["Giải thích chi tiết", "Cho thêm ví dụ"] as const)
                : ([
                    "Luyện phỏng vấn bằng tiếng Anh",
                    "Đố mình một câu TOEIC",
                  ] as const)
              ).map((t) => (
                <button key={t} onClick={() => send(tr(t), t)}>
                  {tr(t)}
                </button>
              ))}
            </div>
          )}
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
          >
            <textarea
              rows={2}
              onKeyDown={(e) => {
                if (
                  e.key === "Enter" &&
                  !e.shiftKey &&
                  !e.nativeEvent.isComposing
                ) {
                  e.preventDefault();
                  send(input);
                }
              }}
              aria-label={tr("Hỏi về tiếng Anh…")}
              maxLength={1500}
              placeholder={tr("Hỏi về tiếng Anh…")}
              value={input}
              disabled={busy}
              onChange={(e) => type(e.target.value)}
            />
            {busy ? (
              <button
                type="button"
                key="cancel"
                onClick={(e) => {
                  e.preventDefault();
                  cancel();
                }}
                aria-label={tr("Dừng trả lời")}
              >
                <Square />
              </button>
            ) : (
              <button
                aria-label={tr("Gửi")}
                className="primary"
                disabled={busy || !input.trim()}
              >
                <Send />
              </button>
            )}
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
