import { testLearning } from "./learning-test.mjs";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { preview } from "vite";
const browser = await chromium.launch({ channel: "chrome" });
const server = await preview({ preview: { port: 4190 } });
const base = server.resolvedUrls.local[0];
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(4000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).last().click();
  await page.goto(base);
  await click("Xem nghĩa và ví dụ");
  await page.locator(".controls [aria-pressed]").click();
  await page.reload();
  await page.locator(".controls [aria-pressed=true]").waitFor();
  await click("Nghe phát âm");
  await click("Từ sau");
  await page.reload();
  await page.locator(".face").waitFor();
  assert.equal(await page.locator(".face .sub").innerText(), "Thẻ 2/80");
  await page.locator(".overview").click();
  assert.equal(await page.locator(".deck-grid button").count(), 16);
  assert.equal(
    await page.locator(".deck-grid [aria-current=true] small").innerText(),
    "1/80",
  );
  await page.locator(".deck-grid button").first().click();
  assert.equal(await page.locator("header select").inputValue(), "test1");
  await page.locator("header select").selectOption("test2");
  assert.equal(await page.locator(".face .sub").innerText(), "Thẻ 2/80");
  await click("Từ trước");
  await click("Lưu từ");
  await click("Từ sau");
  await click("Từ sau");
  await click("Lưu từ");
  await click("Yêu thích");
  assert.equal(await page.locator(".words button").count(), 2);
  await click("Tập trung");
  assert(await page.locator("aside").isHidden());
  await page.keyboard.press("ArrowLeft");
  assert.equal(await page.locator(".face .sub").innerText(), "Thẻ 1/80");
  await page.keyboard.press("Escape");
  await page.locator(".reset-filter").click();
  await click("Trợ lý AI");
  await page.route(
    "**/api/chat",
    async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 700));
      await route.fulfill({ body: "late response" });
    },
    { times: 1 },
  );
  await page.locator(".chat textarea").fill("hello");
  await click("Gửi");
  await click("Dừng trả lời");
  assert.equal(await page.locator(".chat textarea").inputValue(), "hello");
  await click("Xóa trò chuyện");
  await click("Đóng trợ lý");
  await click("Chọn nghĩa");
  await page.locator(".option").first().press("1");
  await page.locator(".option.good svg").waitFor();
  await click("Hỏi AI");
  await page.route("**/api/chat", (route) =>
    route.fulfill({ contentType: "text/plain", body: "Mock response" }),
  );
  await click("Giải thích chi tiết");
  await page.getByText("Mock response").waitFor();
  await click("Đóng trợ lý");
  await click("Tiếp theo");
  await click("Đóng");
  await click("Ngữ pháp");
  await click("Chương sau");
  const chapter = await page.locator("article h2").textContent();
  await page.reload();
  assert.equal(await page.locator("article h2").textContent(), chapter);
  await click("Chương trước");
  await page.locator(".chapter-menu summary").click();
  await page.locator(".chapter-menu button").first().click();
  assert.equal(await page.evaluate(() => document.activeElement.id), "rule-0");
  await page.getByText(/Kiểm tra chương/).click();
  await page.locator(".option").first().click();
  await click("Đóng");
  await page.setViewportSize({ width: 375, height: 750 });
  for (const path of ["grammar.html", "index.html"]) {
    await page.goto(base + path);
    await page.locator("h1").waitFor();
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  }
  await click("Trợ lý AI");
  await page.getByPlaceholder("Hỏi về tiếng Anh…").waitFor();
  await page.keyboard.press("Escape");
  for (const [lang, label] of [
    ["en", "Card"],
    ["ja", "カード"],
    ["vi", "Thẻ"],
  ]) {
    await page.locator(".language").selectOption(lang);
    await page.reload();
    await page.locator(".face").waitFor();
    assert.equal(await page.locator("html").getAttribute("lang"), lang);
    assert.equal(await page.locator(".face .sub").innerText(), label + " 1/80");
    const labels = {
      en: [
        "Adjective",
        "Set 2",
        "Parts of speech and word order",
        "Quiz progress",
        "Explain in detail",
      ],
      vi: [
        "Tính từ",
        "Bộ 2",
        "Từ loại và vị trí trong câu",
        "Tiến độ kiểm tra",
        "Giải thích chi tiết",
      ],
      ja: [
        "形容詞",
        "セット 2",
        "品詞と語順",
        "テストの進捗",
        "詳しく説明して",
      ],
    }[lang];
    assert.equal(
      (await page.locator(".face .tag").innerText()).trim(),
      labels[0],
    );
    assert.equal(
      await page.locator("header option:checked").textContent(),
      labels[1],
    );
    await page.locator(".reveal").click();
    assert.equal(
      await page.locator(".answer h3").textContent(),
      "thường xuyên",
    );
    await page.locator(".ask").click();
    await page.getByRole("button", { name: labels[4] }).waitFor();
    await click(labels[4]);
    await page.locator(".history .model").waitFor();
    await page.keyboard.press("Escape");
    const alternate = lang === "en" ? "ja" : "en";
    await page.locator(".language").selectOption(alternate);
    await page.locator(".assistant").click();
    assert(
      (await page.locator(".history .user").innerText()).includes(
        alternate === "ja" ? "詳しく説明して" : "Explain in detail",
      ),
    );
    await page.keyboard.press("Escape");
    await page.locator(".language").selectOption(lang);
    await page.locator("#word-search").fill("zzzzzzzz");
    assert.equal(
      await page.locator("aside .words p").textContent(),
      {
        vi: "Không có từ phù hợp.",
        en: "No matching words.",
        ja: "該当する単語がありません。",
      }[lang],
    );
    await page.locator("aside .words button").first().click();
    for (const mode of await page.locator(".modes button").all()) {
      const name = await mode.innerText();
      await mode.click();
      assert.equal(
        await page.locator(".modal h2").first().innerText(),
        name.trim(),
      );
      await page.locator(".option").first().click();
      await page.locator(".modal [role=status]").waitFor();
      await page.keyboard.press("Escape");
    }
    await page.locator("nav .tabs button").nth(1).click();
    await page.locator(".grammar .words button").first().click();
    assert.equal(await page.locator("article h2").textContent(), labels[2]);
    let headingCount = 0;
    for (const item of await page.locator(".grammar .words button").all()) {
      await item.click();
      const title = await page.locator("article h2").innerText();
      assert((await item.textContent()).includes(title));
      if (lang !== "vi") assert(!/[ăâđêôơưẠ-ỹ]/iu.test(title));
      for (const heading of await page
        .locator("article section h3")
        .allInnerTexts()) {
        headingCount++;
        if (lang !== "vi") assert(!/[ăâđêôơưẠ-ỹ]/iu.test(heading), heading);
      }
    }
    assert.equal(headingCount, 32);
    await page.locator("article .primary").click();
    assert.equal(
      await page.locator(".modal progress").getAttribute("aria-label"),
      labels[3],
    );
    const length = Number(
      await page.locator(".modal progress").getAttribute("max"),
    );
    const requests = [];
    await page.route("**/api/analyze", (route) => {
      requests.push(route.request().postDataJSON());
      return route.fulfill({ contentType: "text/plain", body: "Analysis OK" });
    });
    let wrong = 0;
    for (let i = 0; i < length; i++) {
      await page.locator(".option").first().click();
      const missed = await page.locator(".option.bad").count();
      assert.equal(await page.locator(".exam-analysis").count(), missed);
      if (missed && ++wrong === 1) {
        const btn = page.locator(".exam-analysis button");
        assert.equal(requests.length, 0);
        await btn.click();
        await page.getByText("Analysis OK").waitFor();
        const data = requests[0];
        assert.equal(data.scope, "single");
        assert.equal(data.language, lang);
        for (const [selector, key] of [
          ["bad", "chosen"],
          ["good", "correct"],
        ])
          assert(
            (await page.locator(".option." + selector).textContent()).includes(
              data.errors[0][key],
            ),
          );
        await btn.click();
        await btn.click();
        await page.getByText("Analysis OK").waitFor();
        assert.equal(requests.length, 1);
      }
      await page.locator(".modal .primary").click();
    }
    if (wrong) {
      await page.locator(".exam-analysis button").first().click();
      await page.getByText("Analysis OK").first().waitFor();
      assert.equal(requests[1].scope, "summary");
      assert.equal(requests[1].incorrect, wrong);
      assert.equal(requests[1].total, length);
    }
    await page.unroute("**/api/analyze");
    assert(
      (await page.locator(".modal h2").last().innerText()).startsWith(
        { vi: "Kết quả", en: "Results", ja: "結果" }[lang],
      ),
    );
    await page.locator(".recap summary").click();
    assert.equal(await page.locator(".recap section").count(), length);
    await page.keyboard.press("Escape");
    await page.locator("nav .tabs button").first().click();
    for (const width of [320, 375, 768, 980]) {
      await page.setViewportSize({ width, height: 800 });
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
    }
    await page.locator(".ask").click();
    assert(!/gemini/i.test(await page.locator(".chat").innerText()));
    await page.keyboard.press("Escape");
  }
  await testLearning(browser, base);
  assert.deepEqual(errors, []);
  console.log("OK");
} finally {
  await browser.close();
  await server.close();
}
