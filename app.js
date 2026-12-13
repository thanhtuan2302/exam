"use strict";

const deckSelect = document.querySelector("#deck-select");
const studyPanel = document.querySelector("#study-panel");
const word = document.querySelector("#word");
const wordType = document.querySelector("#word-type");
const pronunciation = document.querySelector("#pronunciation");
const meaning = document.querySelector("#meaning");
const example = document.querySelector("#example");
const exampleAudioButton = document.querySelector("#example-audio");
const translation = document.querySelector("#translation");
const translationToggle = document.querySelector("#translation-toggle");
const position = document.querySelector("#position");
const reveal = document.querySelector("#reveal");
const answer = document.querySelector("#answer");
const sound = document.querySelector("#sound");
const previous = document.querySelector("#previous");
const next = document.querySelector("#next");
const learnedButton = document.querySelector("#learned");
const progress = document.querySelector("#deck-progress");
const progressLabel = document.querySelector("#progress-label");
const notice = document.querySelector("#notice");
const wordList = document.querySelector("#word-list");
const search = document.querySelector("#search");
const searchStatus = document.querySelector("#search-status");
const listCount = document.querySelector("#list-count");
const noResults = document.querySelector("#no-results");
const noResultsMessage = document.querySelector("#no-results-message");
const resetList = document.querySelector("#reset-list");
const filterButtons = [...document.querySelectorAll("[data-filter]")];

let currentIndex = 0;
let listFilter = "all";
let vocabulary;
let learned;
const unsavedLearnedByDeck = new Map();

function learnedKey(deckId) {
  return `vocaprep.${deckId}.learned`;
}

function loadLearned(deckId) {
  if (unsavedLearnedByDeck.has(deckId)) return unsavedLearnedByDeck.get(deckId);
  let stored;
  try {
    stored = JSON.parse(localStorage.getItem(learnedKey(deckId)));
  } catch {
    return new Set();
  }
  const deckWords = new Set(vocabularyDecks[deckId].map((entry) => entry.word));
  return new Set(Array.isArray(stored) ? stored.filter((item) => deckWords.has(item)) : []);
}

function showDeck() {
  const deckId = deckSelect.value;
  studyPanel.dataset.deck = deckId;
  vocabulary = vocabularyDecks[deckId];
  learned = loadLearned(deckId);
  search.value = "";
  progress.max = vocabulary.length;
  renderProgress();
  setListFilter("all");
  showWord(0);
}

function normalize(text) {
  return text.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "").replaceAll("đ", "d").trim();
}

function setAnswerVisible(isVisible) {
  answer.hidden = !isVisible;
  reveal.setAttribute("aria-expanded", String(isVisible));
  reveal.firstChild.textContent = isVisible ? "Ẩn nghĩa và ví dụ " : "Hiện nghĩa và ví dụ ";
  reveal.querySelector("span").textContent = isVisible ? "↑" : "↓";
  if (!isVisible) {
    if (audioPlayer?.getAttribute("src") === exampleAudioPath(deckSelect.value, vocabulary[currentIndex].word)) stopAudio();
    setTranslationVisible(false);
  }
}

function setTranslationVisible(isVisible) {
  translation.hidden = !isVisible;
  translationToggle.setAttribute("aria-expanded", String(isVisible));
  translationToggle.textContent = isVisible ? "Ẩn bản dịch" : "Hiện bản dịch";
}

function renderListSelection() {
  for (const button of wordList.querySelectorAll(".word-row")) {
    if (Number(button.dataset.index) === currentIndex) button.setAttribute("aria-current", "true");
    else button.removeAttribute("aria-current");
    button.querySelector(".row-learned").hidden = !learned.has(vocabulary[Number(button.dataset.index)].word);
  }
}

function showWord(index) {
  stopAudio();
  notice.hidden = true;
  currentIndex = index;
  const entry = vocabulary[index];
  word.textContent = entry.word;
  wordType.textContent = entry.level ? `${entry.type} · ${entry.level}` : entry.type;
  pronunciation.hidden = !entry.pronunciation;
  pronunciation.textContent = entry.pronunciation ? `/${entry.pronunciation}/` : "";
  position.textContent = `${index + 1} / ${vocabulary.length}`;
  meaning.textContent = entry.meaning;
  example.textContent = entry.example;
  translationToggle.hidden = !entry.translation;
  translation.textContent = entry.translation ?? "";
  sound.setAttribute("aria-label", `Nghe phát âm từ ${entry.word}`);
  learnedButton.setAttribute("aria-pressed", String(learned.has(entry.word)));
  previous.disabled = index === 0;
  next.disabled = index === vocabulary.length - 1;
  setAnswerVisible(false);
  renderListSelection();
}

function renderProgress() {
  progress.value = learned.size;
  progressLabel.textContent = `Đã thuộc ${learned.size} / ${vocabulary.length} từ`;
}

function setListFilter(filter) {
  listFilter = filter;
  for (const button of filterButtons) {
    button.setAttribute("aria-pressed", String(button.dataset.filter === filter));
  }
  renderWordList();
}

function renderWordList({ resetScroll = true } = {}) {
  const query = normalize(search.value);
  const fragment = document.createDocumentFragment();
  let matches = 0;

  for (const [index, entry] of vocabulary.entries()) {
    if (query && !normalize(entry.word).includes(query) && !normalize(entry.meaning).includes(query)) continue;
    if (listFilter === "learned" && !learned.has(entry.word)) continue;
    if (listFilter === "unlearned" && learned.has(entry.word)) continue;
    matches++;
    const item = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "word-row";
    button.dataset.index = index;

    const number = document.createElement("span");
    number.className = "row-index";
    number.setAttribute("aria-hidden", "true");
    number.textContent = String(index + 1).padStart(2, "0");

    const label = document.createElement("span");
    label.className = "row-word";
    label.lang = "en";
    label.textContent = entry.word;

    const check = document.createElement("span");
    check.className = "row-learned";
    check.textContent = "✓";
    check.setAttribute("aria-label", "Đã thuộc");

    button.append(number, label, check);
    item.append(button);
    fragment.append(item);
  }

  wordList.replaceChildren(fragment);
  if (resetScroll) wordList.scrollTop = 0;
  listCount.textContent = `${matches} từ`;
  searchStatus.textContent = `Tìm thấy ${matches} từ.`;
  noResults.hidden = matches !== 0;
  noResultsMessage.textContent = query
    ? "Không tìm thấy từ phù hợp."
    : listFilter === "learned" ? "Bạn chưa đánh dấu từ nào là đã thuộc." : "Bạn đã thuộc tất cả từ trong bộ này.";
  renderListSelection();
}

function showNotice(message) {
  notice.textContent = message;
  notice.hidden = false;
}

let audioPlayer;
let audioRequest = 0;

function audioFilename(word) {
  return word.normalize("NFC").toLowerCase()
    .replace(/[^a-z0-9-]/gu, (letter) => `_${letter.codePointAt(0).toString(16)}_`);
}

function pronunciationPath(word) {
  return `assets/audio/${audioFilename(word)}.wav`;
}

function exampleAudioPath(deckId, word) {
  return `assets/audio/examples/${deckId}/${audioFilename(word)}.wav`;
}

function stopAudio() {
  audioRequest++;
  audioPlayer?.pause();
}

function playAudio(source, reportError) {
  stopAudio();
  const request = audioRequest;
  const player = audioPlayer ??= new Audio();
  if (player.getAttribute("src") !== source || player.error) player.src = source;
  else if (player.readyState > 0) player.currentTime = 0;
  player.play().catch(() => {
    if (request === audioRequest) reportError("Không tải được âm thanh. Hãy kiểm tra kết nối rồi bấm Nghe lại.");
  });
}

function speakWord() {
  notice.hidden = true;
  playAudio(pronunciationPath(vocabulary[currentIndex].word), showNotice);
}

function moveCard(step) {
  const index = currentIndex + step;
  if (index < 0 || index >= vocabulary.length) return;
  showWord(index);
  const selected = wordList.querySelector('[aria-current="true"]');
  if (!selected) return;
  const rowBounds = selected.getBoundingClientRect();
  const listBounds = wordList.getBoundingClientRect();
  if (rowBounds.top < listBounds.top) wordList.scrollTop += rowBounds.top - listBounds.top;
  else if (rowBounds.bottom > listBounds.bottom) wordList.scrollTop += rowBounds.bottom - listBounds.bottom;
}

function selectWord(item) {
  showWord(Number(item.dataset.index));
  word.focus({ preventScroll: true });
  if (window.matchMedia("(max-width: 760px)").matches) {
    studyPanel.scrollIntoView({ block: "start" });
  }
}

previous.addEventListener("click", () => moveCard(-1));
next.addEventListener("click", () => moveCard(1));
reveal.addEventListener("click", () => setAnswerVisible(answer.hidden));
translationToggle.addEventListener("click", () => setTranslationVisible(translation.hidden));
exampleAudioButton.addEventListener("click", () => {
  notice.hidden = true;
  playAudio(exampleAudioPath(deckSelect.value, vocabulary[currentIndex].word), showNotice);
});
sound.addEventListener("click", speakWord);
deckSelect.addEventListener("change", showDeck);
search.addEventListener("input", () => renderWordList());
search.addEventListener("keydown", (event) => {
  if (event.key !== "Enter" || event.isComposing) return;
  const firstMatch = wordList.querySelector(".word-row");
  if (firstMatch) selectWord(firstMatch);
});
for (const button of filterButtons) {
  button.addEventListener("click", () => setListFilter(button.dataset.filter));
}
resetList.addEventListener("click", () => {
  search.value = "";
  setListFilter("all");
  search.focus();
});
wordList.addEventListener("click", (event) => {
  const item = event.target.closest(".word-row");
  if (item) selectWord(item);
});
document.addEventListener("keydown", (event) => {
  if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (event.target !== document.body && !studyPanel.contains(event.target)) return;
  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
  event.preventDefault();
  moveCard(event.key === "ArrowLeft" ? -1 : 1);
});

function renderLearnedState() {
  learnedButton.setAttribute("aria-pressed", String(learned.has(vocabulary[currentIndex].word)));
  renderProgress();
  if (listFilter === "all") renderListSelection();
  else renderWordList({ resetScroll: false });
}

learnedButton.addEventListener("click", () => {
  const deckId = deckSelect.value;
  const entry = vocabulary[currentIndex];
  const wasLearned = learned.has(entry.word);
  learned = loadLearned(deckId);
  if (wasLearned) learned.delete(entry.word);
  else learned.add(entry.word);
  renderLearnedState();
  try {
    localStorage.setItem(learnedKey(deckId), JSON.stringify([...learned]));
    unsavedLearnedByDeck.delete(deckId);
  } catch {
    unsavedLearnedByDeck.set(deckId, learned);
    showNotice("Trình duyệt không thể lưu các từ đã thuộc sau khi đóng trang.");
  }
});

window.addEventListener("storage", (event) => {
  const deckId = deckSelect.value;
  if (event.key !== null && event.key !== learnedKey(deckId)) return;
  learned = loadLearned(deckId);
  renderLearnedState();
});

showDeck();
