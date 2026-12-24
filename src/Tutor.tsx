import { useEffect, useState, useRef } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Sparkles, X, Send, Trash2 } from "lucide-react";
import { useTutor } from "./store";
type Message = { role: "user" | "model"; text: string; topic?: string };
export function Tutor() {
  const { open, topic, close } = useTutor();
  const [messages, update] = useState<Message[]>([]),
    [input, type] = useState(""),
    [busy, setBusy] = useState(false),
    [error, report] = useState("");
  const controller = useRef<AbortController | null>(null),
    end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (open) end.current?.scrollIntoView();
  }, [messages, open]);
  function clear() {
    controller.current?.abort();
    controller.current = null;
    setBusy(false);
    update([]);
    report("");
    type("");
  }
  async function send(text: string) {
    if (!text.trim() || busy) return;
    const request = new AbortController();
    controller.current = request;
    const next: Message[] = [
      ...messages,
      { role: "user", text: text.trim(), topic },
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
          messages: next.slice(-11).map((m) => ({
            role: m.role,
            text: (
              (m.topic ? "Bài học: " + m.topic.slice(0, 650) + "\n" : "") +
              m.text
            ).slice(0, m.role === "user" ? 2200 : 3500),
          })),
        }),
      });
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
          ? "Đã đạt giới hạn Gemini. Hãy thử lại sau."
          : status === 503
            ? "Máy chủ chưa cấu hình Gemini."
            : "Chưa nhận được phản hồi từ máy chủ. Vui lòng thử lại.",
      );
      update(messages);
      type(text);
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
              Trợ lý Gemini
            </Dialog.Title>
            <div className="flex gap-1">
              <button aria-label="Xóa trò chuyện" onClick={clear}>
                <Trash2 />
              </button>
              <Dialog.Close aria-label="Đóng trợ lý">
                <X />
              </Dialog.Close>
            </div>
          </div>
          {topic && <div className="context">{topic}</div>}
          <div className="history" aria-live="polite">
            {!messages.length && (
              <p>
                Bạn muốn luyện gì hôm nay? Tin nhắn và bài học liên quan sẽ được
                gửi đến Gemini.
              </p>
            )}
            {messages.map((m, i) => (
              <div key={i} className={m.role}>
                {m.topic && <small>{m.topic}</small>}
                {m.text}
              </div>
            ))}
            {busy && <p>Đang trả lời…</p>}
            <div ref={end} />
          </div>
          {error && <p role="alert">{error}</p>}
          {topic && !busy && (
            <div className="flex gap-2 flex-wrap">
              {["Giải thích chi tiết", "Cho thêm ví dụ"].map((t) => (
                <button key={t} onClick={() => send(t)}>
                  {t}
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
            <input
              maxLength={1500}
              placeholder="Hỏi về tiếng Anh…"
              value={input}
              disabled={busy}
              onChange={(e) => type(e.target.value)}
            />
            <button
              aria-label="Gửi"
              className="primary"
              disabled={busy || !input.trim()}
            >
              <Send />
            </button>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
