import assert from "node:assert/strict";
import { vocabularyDecks } from "./src/vocabulary.js";
import { readFile } from "node:fs/promises";
export async function testLearning(browser, base) {
  const p = await browser.newPage();
  p.setDefaultTimeout(4000);
  const l = (s) => p.locator(s);
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).last().click();
  const data = () =>
    p.evaluate(() => JSON.parse(localStorage.getItem("toeic.study.v1")));
  await p.goto(base);
  await p.evaluate(() =>
    localStorage.setItem("vocaprep.test2.learned", '["frequent"]'),
  );
  await p.reload();
  await l(".save-word").click();
  await click("Tổng quan");
  await l(".dashboard").waitFor();
  await l(".daily select").first().selectOption("20");
  await l(".daily select").last().selectOption("30");
  assert.equal(await l(".bars>div").count(), 30);
  await l(".journal .primary").click();
  await click("Xem đáp án");
  await click("Đã nhớ");
  await click("Hoàn thành");
  assert.equal((await data()).history[0].score, 1);
  await l(".journal-nav button").nth(1).click();
  assert.equal(await l(".log b").first().innerText(), "frequent");
  await click("Ghép nghĩa");
  const entries = Object.values(vocabularyDecks).flat();
  const pairs = await l(".pair-board button").allTextContents();
  for (let i = 0; i < 10; i += 2) {
    const meanings = entries
      .filter((w) => w.word === pairs[i])
      .map((w) => w.meaning);
    const j = pairs.findIndex((w, i) => i % 2 === 1 && meanings.includes(w));
    await l(".pair-board button").nth(i).click();
    await l(".pair-board button").nth(j).click();
  }
  await click("Hoàn thành");
  assert.equal((await data()).history[0].score, 5);
  await click("Xếp chữ");
  await click("Xáo trộn");
  await click("Gợi ý");
  assert.equal(await l(".game-tools button[aria-pressed=true]").count(), 1);
  for (let i = 0; i < 8; i++) {
    await l(".session input").fill("incorrect-answer");
    await click("Kiểm tra");
    await click("Tiếp theo");
  }
  await click("Hoàn thành");
  assert.equal((await data()).history[0].total, 8);
  await click("Tiếp tục học");
  await click("Chọn nghĩa");
  const prompt = await l(".modal h2").last().innerText();
  const meaning = vocabularyDecks.test2.find((w) =>
    prompt.startsWith(w.word + " có nghĩa"),
  ).meaning;
  const options = await l(".option").allTextContents();
  await l(".option")
    .nth(options.findIndex((t) => !t.endsWith(meaning)))
    .click();
  await click("Đóng");
  await click("Tổng quan");
  await l(".journal-nav button").nth(2).click();
  assert.equal(await l("details").count(), 1);
  await l(".journal .primary").click();
  await l(".option")
    .nth((await data()).mistakes[0].answer)
    .click();
  await click("Kết quả");
  await click("Đóng");
  assert.equal((await data()).mistakes.length, 0);
  const download = p.waitForEvent("download");
  await click("Xuất JSON");
  const buffer = await readFile(await (await download).path());
  assert(!buffer.toString().includes("GEMINI_API_KEY"));
  const input = l("input[type=file]");
  await input.setInputFiles({
    name: "invalid.json",
    mimeType: "application/json",
    buffer: Buffer.from("{}"),
  });
  await l(".extras [role=alert]").waitFor();
  assert.equal((await data()).goal, 20);
  await l(".daily select").first().selectOption("5");
  p.once("dialog", (dialog) => dialog.accept());
  await Promise.all([
    p.waitForEvent("load"),
    input.setInputFiles({
      name: "restore.json",
      mimeType: "application/json",
      buffer,
    }),
  ]);
  await l(".dashboard").waitFor();
  assert.equal((await data()).goal, 20);
  for (const lang of ["vi", "en", "ja"]) {
    await l(".language").selectOption(lang);
    for (const width of [320, 375, 768, 1000, 1280]) {
      await p.setViewportSize({ width, height: 850 });
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        lang + width,
      );
    }
  }
  await p.close();
}
