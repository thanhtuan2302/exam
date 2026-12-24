import { useEffect, useState, useRef } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Sparkles, X, Send, Settings, Trash2 } from "lucide-react";
import { useTutor } from "./store";
type Message = { role: "user" | "model"; text: string; topic?: string };
export function Tutor() {
  const { open, topic, close } = useTutor();
  const localKey = import.meta.env.DEV
    ? import.meta.env.VITE_GEMINI_API_KEY
    : "";
  const [key, setKey] = useState<string>(localKey || ""),
    [draft, edit] = useState(""),
    [settings, configure] = useState(false),
    [messages, update] = useState<Message[]>([]),
    [input, type] = useState(""),
    [busy, setBusy] = useState(false),
    [error, report] = useState("");
  const controller = useRef<AbortController | null>(null),
    end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (open && key) void import("@google/genai").catch(() => {});
  }, [open, key]);
  useEffect(() => {
    if (open) end.current?.scrollIntoView();
  }, [messages, open, settings]);
  function clear() {
    controller.current?.abort();
    controller.current = null;
    setBusy(false);
    update([]);
    report("");
    type("");
  }
  async function send(text: string) {
    if (!text.trim() || busy || !key) return;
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
      const { GoogleGenAI, ThinkingLevel } = await import("@google/genai");
      const ai = new GoogleGenAI({ apiKey: key });
      const stream = await ai.models.generateContentStream({
        model: "gemini-3.1-flash-lite",
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
          abortSignal: request.signal,
          systemInstruction:
            "Bạn là gia sư TOEIC. Giải thích ngắn gọn bằng tiếng Việt kèm ví dụ tiếng Anh. Dùng văn bản thuần.",
        },
        contents: next.slice(-11).map((m) => ({
          role: m.role,
          parts: [
            { text: (m.topic ? "Bài học: " + m.topic + "\n" : "") + m.text },
          ],
        })),
      });
      let reply = "";
      for await (const chunk of stream) {
        if (controller.current !== request) return;
        reply += chunk.text ?? "";
        update([...next, { role: "model", text: reply }]);
      }
      if (!reply) throw new Error();
    } catch (e) {
      if (controller.current !== request) return;
      const status = (e as { status?: number }).status;
      report(
        status === 429
          ? "Đã đạt giới hạn Gemini. Hãy thử lại sau."
          : status === 400 || status === 403
            ? "Hãy kiểm tra API key và quyền truy cập Gemini."
            : "Không nhận được phản hồi. Kiểm tra mạng và API key rồi thử lại.",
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
          edit("");
          configure(false);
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
              {key && (
                <>
                  <button aria-label="Xóa trò chuyện" onClick={clear}>
                    <Trash2 />
                  </button>
                  <button
                    aria-label="Cài đặt AI"
                    onClick={() => configure(!settings)}
                  >
                    <Settings />
                  </button>
                </>
              )}
              <Dialog.Close aria-label="Đóng trợ lý">
                <X />
              </Dialog.Close>
            </div>
          </div>
          {!key || settings ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (draft.trim()) {
                  clear();
                  setKey(draft.trim());
                  edit("");
                  configure(false);
                }
              }}
            >
              <p>
                Nhập key cá nhân từ{" "}
                <a
                  href="https://aistudio.google.com/apikey"
                  target="_blank"
                  rel="noreferrer"
                >
                  Google AI Studio
                </a>
                . Key nhập tại đây chỉ dùng đến khi tải lại trang. Người có
                quyền truy cập trình duyệt có thể xem key.
              </p>
              {localKey && (
                <p>
                  Khi tải lại trang, ứng dụng sẽ dùng khóa trong
                  .env.development.local. Để xóa hẳn, hãy xóa khóa trong tệp đó.
                </p>
              )}
              <p>
                Khi bạn gửi câu hỏi, Gemini nhận nội dung bài kèm theo và các
                tin nhắn gần đây. API có thể phát sinh phí.
              </p>
              <input
                aria-label="Gemini API Key"
                type="password"
                placeholder="Gemini API Key"
                autoComplete="off"
                value={draft}
                onChange={(e) => edit(e.target.value)}
              />
              <div className="row mt-3">
                <button className="primary" disabled={!draft.trim()}>
                  Dùng key
                </button>
                {key && (
                  <button
                    type="button"
                    onClick={() => {
                      clear();
                      setKey("");
                      edit("");
                    }}
                  >
                    Xóa key
                  </button>
                )}
              </div>
            </form>
          ) : (
            <>
              {topic && <div className="context">{topic}</div>}
              <div className="history" aria-live="polite">
                {!messages.length && <p>Bạn muốn luyện gì hôm nay?</p>}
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
            </>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
