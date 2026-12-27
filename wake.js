const originUrl = "EXAM_ORIGIN";
const panel = document.getElementById("startup");
panel.dataset.waking = "";
const label = panel.querySelector("span");
const initialText = label.textContent;
const retry = document.createElement("button");
retry.textContent = { en: "Try again", ja: "再試行" }[label.lang] || "Thử lại";
retry.onclick = waitForExam;

async function waitForExam() {
  retry.remove();
  label.textContent = initialText;
  const deadline = Date.now() + 120000;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(originUrl + "/api/ready", {
        cache: "no-store",
        signal: AbortSignal.timeout(15000),
      });
      if (response.ok && (await response.json()).examReady === true) {
        panel.style.setProperty("--loaded", getComputedStyle(panel, "::after").backgroundSize);
        panel.dataset.ready = "";
        await new Promise(resolve => setTimeout(resolve, 350));
        location.replace(originUrl + "/");
        return;
      }
    } catch {
      // Render can return its own HTML page during startup.
    }
    await new Promise((resolve) => setTimeout(resolve, 3000));
  }
  label.textContent = {
    en: "Unable to connect to Exam.",
    ja: "Exam に接続できません。",
  }[label.lang] || "Chưa kết nối được với Exam.";
  panel.append(retry);
}

waitForExam();
