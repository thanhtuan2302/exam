(() => {
  const screen = document.getElementById("startup");
  screen.hidden = false;
  try {
    screen.dataset.theme = localStorage.getItem("toeic.theme");
    const lang = localStorage.getItem("toeic.language");
    if (lang === "en" || lang === "ja") {
      const label = screen.querySelector("span");
      label.lang = lang;
      label.textContent = lang === "en" ? "Loading lessons…" : "レッスンを読み込み中…";
    }
  } catch {
    // Keep the defaults when storage is unavailable.
  }
})();
