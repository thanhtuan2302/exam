import assert from "node:assert/strict";
import express from "express";
import { chromium } from "playwright";
import { createChat } from "./chat.mjs";
import { vocabularyDecks } from "./src/vocabulary.js";

process.env.GEMINI_API_KEY = "mock";
const app = createChat();
app.use(express.static("dist"));
const server = app.listen(0, "127.0.0.1");
const browser = await chromium.launch({ channel: "chrome" });
let calls = 0;
const original = global.fetch;
try {
  global.fetch = async () => {
    const item = {
      word: "increase",
      sentence: "We plan to ____ production by ten percent.",
      distractors: ["attend", "borrow", "arrive"],
      explanation: "A rise in output.",
    };
    if (!calls++) item.distractors[0] = item.word;
    const text = JSON.stringify([item]);
    return new Response(
      "data: " +
        JSON.stringify({
          candidates: [{ content: { role: "model", parts: [{ text }] } }],
        }) +
        "\n\n",
      { headers: { "Content-Type": "text/event-stream" } },
    );
  };
  const page = await browser.newPage();
  page.setDefaultTimeout(5000);
  await page.addInitScript(
    (list) =>
      localStorage.setItem("vocaprep.test1.learned", JSON.stringify(list)),
    vocabularyDecks.test1.slice(1).map((x) => x.word),
  );
  await page.goto("http://127.0.0.1:" + server.address().port);
  await page.locator("header select").selectOption("test1");
  const btn = page.locator(".ai-practice button");
  const request = page.waitForRequest("**/api/practice");
  await btn.click();
  assert.deepEqual((await request).postDataJSON().ids, ["test1:0"]);
  await page.locator(".ai-practice [role=alert]").waitFor();
  await btn.click();
  await page.locator(".option").filter({ hasText: "increase" }).click();
  await page.locator(".option.good").waitFor();
  await page.locator(".quiz .primary").click();
  assert.match(await page.locator(".quiz h2").last().innerText(), /1 \/ 1/);
  assert.equal(calls, 2);
  console.log("AI practice OK");
} finally {
  global.fetch = original;
  await browser.close();
  server.close();
}
