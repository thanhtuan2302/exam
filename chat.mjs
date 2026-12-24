import express from "express";
import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import { existsSync } from "node:fs";
import { once } from "node:events";

export function createChat() {
  if (!process.env.RENDER && existsSync(".env.development.local"))
    process.loadEnvFile(".env.development.local");
  const apiKey = process.env.GEMINI_API_KEY;
  const ai = apiKey ? new GoogleGenAI({ apiKey }) : null;
  const app = express();
  app.disable("x-powered-by");
  if (process.env.RENDER) app.set("trust proxy", 1);
  const counts = new Map();
  let minute = 0,
    total = 0,
    active = 0,
    day = 0,
    daily = 0;
  app.post("/api/chat", express.json({ limit: "48kb" }), async (req, res) => {
    const fail = (code) => res.status(code).end();
    if (!ai) return fail(503);
    if (
      !req.is("application/json") ||
      (req.headers.origin &&
        new URL(req.headers.origin).host !== req.headers.host)
    )
      return fail(403);
    const { messages, language } = req.body ?? {};
    const replyLanguage =
      language === "ja"
        ? "tiếng Nhật"
        : language === "en"
          ? "tiếng Anh"
          : "tiếng Việt";
    if (
      !Array.isArray(messages) ||
      !messages.length ||
      messages.length > 11 ||
      messages.length % 2 === 0 ||
      messages.some(
        (m, i) =>
          m?.role !== (i % 2 ? "model" : "user") ||
          typeof m.text !== "string" ||
          !m.text.trim() ||
          m.text.length > (i % 2 ? 3500 : 2200),
      )
    )
      return fail(400);
    const now = Date.now();
    if (Math.floor(now / 60000) !== minute) {
      minute = Math.floor(now / 60000);
      counts.clear();
      total = 0;
    }
    if (Math.floor(now / 86400000) !== day) {
      day = Math.floor(now / 86400000);
      daily = 0;
    }
    const count = counts.get(req.ip) || 0;
    if (count >= 8 || total >= 30 || active >= 5 || daily >= 300)
      return fail(429);
    counts.set(req.ip, count + 1);
    total++;
    daily++;
    active++;
    const controller = new AbortController();
    res.on("close", () => controller.abort());
    try {
      const stream = await ai.models.generateContentStream({
        model: "gemini-3.1-flash-lite",
        config: {
          abortSignal: AbortSignal.any([
            controller.signal,
            AbortSignal.timeout(60000),
          ]),
          thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
          maxOutputTokens: 768,
          systemInstruction:
            "Bạn là Trợ lý AI, gia sư tiếng Anh của TOEIC Master. Chỉ hỗ trợ học tiếng Anh. Giải thích ngắn gọn bằng " +
            replyLanguage +
            " kèm ví dụ tiếng Anh. Dùng văn bản thuần.",
        },
        contents: messages.map(({ role, text }) => ({
          role,
          parts: [{ text }],
        })),
      });
      res.set({
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store, no-transform",
        "X-Content-Type-Options": "nosniff",
      });
      for await (const chunk of stream) {
        if (res.destroyed) break;
        if (chunk.text && !res.write(chunk.text))
          await once(res, "drain", { signal: controller.signal });
      }
      res.end();
    } catch (e) {
      if (!res.headersSent) fail(e.status === 429 ? 429 : 502);
      else res.destroy();
    } finally {
      active--;
    }
  });
  app.use((err, req, res, next) =>
    res.status(err.status === 413 ? 413 : 400).end(),
  );
  return app;
}
