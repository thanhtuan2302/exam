import { chromium } from "playwright";
import assert from "node:assert/strict";
import { preview } from "vite";
const browser = await chromium.launch({ channel: "chrome" });
const server = await preview({ preview: { port: 4190 } });
const base = server.resolvedUrls.local[0];
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(4000);
  page.on("pageerror", (e) => console.error(e.message));
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).last().click();
  await page.goto(base);
  await click("Xem nghĩa và ví dụ");
  await page.locator(".controls [aria-pressed]").click();
  await page.reload();
  await page.locator(".controls [aria-pressed=true]").waitFor();
  await click("Nghe phát âm");
  await click("Từ sau");
  await click("Chọn nghĩa");
  await page.locator(".option").first().click();
  await click("Hỏi AI");
  await page.route("https://generativelanguage.googleapis.com/**", (route) =>
    route.fulfill({
      contentType: "text/event-stream",
      body:
        "data: " +
        JSON.stringify({
          candidates: [
            { content: { role: "model", parts: [{ text: "Mock response" }] } },
          ],
        }) +
        "\n\n",
    }),
  );
  await page.getByPlaceholder("Gemini API Key").fill("test-dummy");
  await click("Dùng key");
  await click("Giải thích chi tiết");
  await page.getByText("Mock response").waitFor();
  await click("Đóng trợ lý");
  await click("Tiếp theo");
  await click("Đóng");
  await click("Ngữ pháp");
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
  await page.getByPlaceholder("Gemini API Key").waitFor();
  console.log("OK");
} finally {
  await browser.close();
  await server.close();
}
