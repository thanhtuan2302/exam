"use strict";

const quizDialog = document.querySelector("#quiz");
const quizOpen = document.querySelector("#quiz-open");
const quizDeck = document.querySelector("#quiz-deck");
const quizSetup = document.querySelector("#quiz-setup");
const quizQuestion = document.querySelector("#quiz-question");
const quizResult = document.querySelector("#quiz-result");
const quizResultTitle = document.querySelector("#quiz-result-title");
const quizPosition = document.querySelector("#quiz-position");
const quizLiveScore = document.querySelector("#quiz-live-score");
const quizInstruction = document.querySelector("#quiz-instruction");
const quizPrompt = document.querySelector("#quiz-prompt");
const quizAudio = document.querySelector("#quiz-audio");
const quizListen = document.querySelector("#quiz-listen");
const quizAudioNotice = document.querySelector("#quiz-audio-notice");
const quizOptions = document.querySelector("#quiz-options");
const quizFeedback = document.querySelector("#quiz-feedback");
const quizNext = document.querySelector("#quiz-next");
const quizFinalScore = document.querySelector("#quiz-final-score");
const quizError = document.querySelector("#quiz-error");
const quizModes = [...quizDialog.querySelectorAll("[data-quiz-mode]")];
const quizInstructions = {
  meaning: "Từ sau có nghĩa là gì?",
  cloze: "Chọn từ điền vào chỗ trống.",
  listening: "",
};
let quizSession;

function shuffled(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const other = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[other]] = [copy[other], copy[i]];
  }
  return copy;
}

const extraClozeForms = {
  "be supposed to": ["are supposed to"],
  "catch up": ["caught up"],
  refer: ["referred"],
  ship: ["shipped"],
};

function clozeForms(entry) {
  const word = entry.word;
  const forms = [word, ...(extraClozeForms[word] ?? [])];
  if (word.includes(" ")) return forms;
  const type = quizType(entry.type);
  const endsInConsonantY = /[^aeiou]y$/.test(word);
  if (type === "noun" || type === "verb") {
    if (endsInConsonantY) forms.push(word.slice(0, -1) + "ies");
    else forms.push(word + (/(?:[sxz]|[cs]h)$/.test(word) ? "es" : "s"));
  }
  if (type === "verb") {
    forms.push(endsInConsonantY ? word.slice(0, -1) + "ied" : word + (word.endsWith("e") ? "d" : "ed"));
    forms.push(word.replace(/([^e])e$/, "$1") + "ing");
  }
  return forms;
}

function blankExample(entry) {
  const forms = clozeForms(entry).map((word) => word
    .replace(/[.*+?^$(){}|[\]\\]/g, "\\$&")
    .replaceAll(" ", "(?:\\s+|\\s*-\\s*)"));
  const pattern = "(?<![\\p{L}\\p{N}])(?:" + forms.join("|") + ")(?![\\p{L}\\p{N}])";
  const match = new RegExp(pattern, "giu");
  const found = entry.example.match(match)?.[0]?.toLowerCase();
  if (!found) return null;
  return {
    prompt: entry.example.replace(match, (text) => text.toLowerCase() === found ? "____" : text),
    answer: found.replace(/\s*-\s*/g, "-"),
  };
}

function quizType(type) {
  return ({ adjective: "adj", adverb: "adv", "adj phrase": "adj", "verb phrase": "verb", "phrasal verb": "verb" })[type] ?? type;
}

function makeQuestion(entry, deck, mode) {
  const field = mode === "meaning" ? "meaning" : "word";
  const cloze = mode === "cloze" ? blankExample(entry) : null;
  const answer = cloze?.answer ?? entry[field];
  const sameType = quizType(entry.type);
  const candidates = shuffled(deck);
  const options = new Map([[answer.normalize("NFC").toLowerCase(), answer]]);
  // Prefer similar word types while keeping answer labels unique.
  for (const candidate of [...candidates.filter((item) => quizType(item.type) === sameType), ...candidates]) {
    if (candidate === entry) continue;
    if (mode === "cloze" && candidate.meaning.toLowerCase() === entry.meaning.toLowerCase()) continue;
    const text = candidate[field];
    const key = text.normalize("NFC").toLowerCase();
    if (!options.has(key)) options.set(key, text);
    if (options.size === 4) break;
  }
  return {
    prompt: mode === "listening" ? "Từ nào vừa được đọc?" : mode === "meaning" ? entry.word : cloze?.prompt,
    answer,
    entry,
    options: shuffled(options.values()),
  };
}

function showQuizView(view) {
  stopAudio();
  for (const section of [quizSetup, quizQuestion, quizResult]) section.hidden = section !== view;
}

function showQuizSetup() {
  showQuizView(quizSetup);
  quizError.hidden = true;
  quizModes[0].focus();
}

function startQuiz(mode) {
  const deck = vocabularyDecks[deckSelect.value];
  const questions = shuffled(deck).map((entry) => makeQuestion(entry, deck, mode));
  if (!questions.length || questions.some((question) => !question.prompt || question.options.length !== 4)) {
    showQuizSetup();
    quizError.textContent = "Bộ này chưa đủ từ để tạo câu hỏi.";
    quizError.hidden = false;
    return;
  }
  quizSession = { mode, questions, index: 0, correct: 0, answered: false };
  showQuizView(quizQuestion);
  renderQuizQuestion();
}

function renderQuizQuestion() {
  const { index, questions, mode } = quizSession;
  const question = questions[index];
  const isListening = mode === "listening";
  stopAudio();
  quizSession.answered = false;
  quizPosition.textContent = `Câu ${index + 1} / ${questions.length}`;
  quizLiveScore.textContent = `Đúng ${quizSession.correct}`;
  quizInstruction.textContent = quizInstructions[mode];
  quizInstruction.hidden = !quizInstructions[mode];
  quizPrompt.textContent = question.prompt;
  quizPrompt.lang = isListening ? "vi" : "en";
  quizPrompt.classList.toggle("quiz-compact-prompt", mode !== "meaning");
  quizAudio.hidden = !isListening;
  quizAudioNotice.hidden = true;
  quizNext.hidden = true;
  quizFeedback.hidden = true;
  quizFeedback.textContent = "";

  quizOptions.replaceChildren(...question.options.map((option, index) => {
    const button = document.createElement("button");
    const letter = document.createElement("span");
    const label = document.createElement("span");
    button.type = "button";
    button.className = "quiz-option";
    letter.className = "quiz-letter";
    letter.textContent = "ABCD"[index];
    label.textContent = option;
    if (mode !== "meaning") label.lang = "en";
    button.append(letter, label);
    button.addEventListener("click", () => answerQuiz(question, option, index));
    return button;
  }));
  (isListening ? quizListen : quizPrompt).focus();
}

function answerQuiz(question, option, index) {
  if (quizSession.answered) return;
  quizSession.answered = true;
  const correct = option === question.answer;
  if (correct) quizSession.correct++;
  for (const [number, button] of [...quizOptions.children].entries()) {
    button.disabled = true;
    if (question.options[number] === question.answer) button.dataset.result = "correct";
    else if (number === index) button.dataset.result = "wrong";
  }
  quizLiveScore.textContent = `Đúng ${quizSession.correct}`;
  const feedback = document.createElement("strong");
  feedback.textContent = correct ? "Chính xác!" : quizSession.mode === "listening" ? "Chưa chính xác." : `Đáp án đúng: ${question.answer}`;
  quizFeedback.dataset.result = correct ? "correct" : "wrong";
  quizFeedback.replaceChildren(feedback);
  if (quizSession.mode === "cloze") {
    const example = document.createElement("p");
    example.lang = "en";
    example.textContent = question.entry.example;
    quizFeedback.append(example);
  }
  if (quizSession.mode === "listening") {
    const details = document.createElement("p");
    const heardWord = document.createElement("span");
    heardWord.lang = "en";
    heardWord.textContent = question.entry.word;
    details.append(heardWord, ` · ${question.entry.meaning}`);
    quizFeedback.append(details);
  }
  quizFeedback.hidden = false;
  quizNext.textContent = quizSession.index === quizSession.questions.length - 1 ? "Xem kết quả" : "Tiếp theo";
  quizNext.hidden = false;
  quizNext.focus();
}

quizOpen.addEventListener("click", () => {
  quizSession = undefined;
  quizDeck.textContent = `${deckSelect.selectedOptions[0].textContent} · ${vocabularyDecks[deckSelect.value].length} câu`;
  if (!quizDialog.open) quizDialog.showModal();
  showQuizSetup();
});
quizDialog.addEventListener("close", stopAudio);
quizListen.addEventListener("click", () => {
  const { questions, index } = quizSession;
  quizAudioNotice.hidden = true;
  playAudio(pronunciationPath(questions[index].entry.word), (message) => {
    quizAudioNotice.textContent = message;
    quizAudioNotice.hidden = false;
  });
});
for (const button of quizModes) button.addEventListener("click", () => startQuiz(button.dataset.quizMode));
quizNext.addEventListener("click", () => {
  if (!quizSession?.answered || quizSession.index >= quizSession.questions.length) return;
  quizSession.index++;
  if (quizSession.index < quizSession.questions.length) {
    renderQuizQuestion();
    return;
  }
  showQuizView(quizResult);
  quizFinalScore.textContent = `${quizSession.correct} / ${quizSession.questions.length} câu đúng`;
  quizResultTitle.focus();
});
document.querySelector("#quiz-retry").addEventListener("click", () => startQuiz(quizSession.mode));
document.querySelector("#quiz-change-mode").addEventListener("click", showQuizSetup);
