"use strict";

const chapterList = document.querySelector("#grammar-topic-list");
const chapterTitle = document.querySelector("#grammar-title");
const chapterSummary = document.querySelector("#grammar-summary");
const chapterRules = document.querySelector("#grammar-rules");
const chapterQuiz = document.querySelector("#chapter-quiz");
const grammarQuestions = [...grammarPdfQuestions, ...grammarPracticeQuestions];
let activeChapter;

function grammarElement(tag, text, className) {
  const element = document.createElement(tag);
  if (text) element.textContent = text;
  if (className) element.className = className;
  return element;
}

function questionsForChapter(chapter) {
  return grammarQuestions.filter((question) => question.chapter === chapter.id);
}

const chapterButtons = grammarChapters.map((chapter, index) => {
  const li = document.createElement("li");
  const button = grammarElement("button", "", "word-row grammar-topic-button");
  button.type = "button";
  const number = grammarElement("span", String(index + 1), "row-index");
  number.setAttribute("aria-hidden", "true");
  button.append(number, grammarElement("span", chapter.title, "row-word"));
  button.addEventListener("click", () => {
    showChapter(index);
    chapterTitle.focus();
  });
  li.append(button);
  chapterList.append(li);
  return button;
});

function showChapter(index) {
  activeChapter = grammarChapters[index];
  for (const [number, button] of chapterButtons.entries()) {
    if (number === index) button.setAttribute("aria-current", "true");
    else button.removeAttribute("aria-current");
  }
  chapterTitle.textContent = activeChapter.title;
  chapterSummary.textContent = activeChapter.summary;
  chapterQuiz.textContent = `Kiểm tra chương · ${questionsForChapter(activeChapter).length} câu`;
  chapterRules.replaceChildren(...activeChapter.rules.map(renderRule));
}

function renderRule(rule) {
  const section = grammarElement("section", "", "grammar-rule");
  const example = grammarElement("div", "", "grammar-example");
  const english = grammarElement("p", rule.example);
  english.lang = "en";
  example.append(english, grammarElement("p", rule.translation, "grammar-example-translation"));
  section.append(
    grammarElement("h3", rule.title),
    grammarElement("p", rule.pattern, "grammar-formula"),
    grammarElement("p", rule.explanation, "grammar-rule-note"),
    example,
  );
  return section;
}

const grammarDialog = document.querySelector("#grammar-quiz");
const grammarScope = document.querySelector("#grammar-quiz-scope");
const questionView = document.querySelector("#grammar-question");
const resultView = document.querySelector("#grammar-result");
const questionPosition = document.querySelector("#grammar-quiz-position");
const currentScore = document.querySelector("#grammar-quiz-score");
const grammarPrompt = document.querySelector("#grammar-prompt");
const grammarOptions = document.querySelector("#grammar-options");
const grammarFeedback = document.querySelector("#grammar-feedback");
const feedbackTitle = document.querySelector("#grammar-feedback-title");
const grammarExplanation = document.querySelector("#grammar-explanation");
const grammarNext = document.querySelector("#grammar-next");
const resultTitle = document.querySelector("#grammar-result-title");
const finalScore = document.querySelector("#grammar-final-score");
const retryMissed = document.querySelector("#grammar-retry-missed");
let grammarSession;

function openGrammarQuiz(title, questions) {
  grammarSession = { title, allQuestions: questions };
  if (!grammarDialog.open) grammarDialog.showModal();
  startGrammarRound(questions);
}

function startGrammarRound(questions) {
  Object.assign(grammarSession, { questions, index: 0, correct: 0, missed: [] });
  grammarScope.textContent = `${grammarSession.title} · ${questions.length} câu`;
  resultView.hidden = true;
  questionView.hidden = false;
  renderGrammarQuestion();
}

function renderGrammarQuestion() {
  const { questions, index, correct } = grammarSession;
  const question = questions[index];
  grammarSession.answered = false;
  questionPosition.textContent = `Câu ${index + 1} / ${questions.length}`;
  currentScore.textContent = `Đúng ${correct}`;
  grammarPrompt.textContent = question.prompt;
  grammarFeedback.hidden = true;
  grammarNext.hidden = true;
  grammarOptions.replaceChildren(...question.options.map((option, index) => {
    const button = grammarElement("button", "", "quiz-option");
    button.type = "button";
    const label = grammarElement("span", option);
    label.lang = "en";
    button.append(grammarElement("span", "ABCD"[index], "quiz-letter"), label);
    button.addEventListener("click", () => submitGrammarAnswer(question, index));
    return button;
  }));
  grammarPrompt.focus();
}

function submitGrammarAnswer(question, selected) {
  if (grammarSession.answered) return;
  grammarSession.answered = true;
  const correct = selected === question.answer;
  if (correct) grammarSession.correct++;
  else grammarSession.missed.push(question);
  for (const [number, button] of [...grammarOptions.children].entries()) {
    button.disabled = true;
    if (number === question.answer) button.dataset.result = "correct";
    else if (number === selected) button.dataset.result = "wrong";
  }
  currentScore.textContent = `Đúng ${grammarSession.correct}`;
  grammarFeedback.dataset.result = correct ? "correct" : "wrong";
  feedbackTitle.textContent = correct ? "Chính xác!" : `Đáp án đúng là ${"ABCD"[question.answer]}.`;
  grammarExplanation.textContent = question.explanation;
  grammarFeedback.hidden = false;
  grammarNext.textContent = grammarSession.index + 1 === grammarSession.questions.length ? "Xem kết quả" : "Tiếp theo";
  grammarNext.hidden = false;
  grammarNext.focus();
}

function showGrammarResult() {
  const { correct, questions, missed } = grammarSession;
  questionView.hidden = true;
  resultView.hidden = false;
  finalScore.textContent = `${correct} / ${questions.length} câu đúng`;
  retryMissed.hidden = !missed.length;
  resultTitle.focus();
}

chapterQuiz.addEventListener("click", () => openGrammarQuiz(activeChapter.title, questionsForChapter(activeChapter)));
document.querySelector("#pdf-quiz").addEventListener("click", () => openGrammarQuiz("Bài tập trong PDF", grammarPdfQuestions));
document.querySelector("#mixed-quiz").addEventListener("click", () => openGrammarQuiz("Kiểm tra tổng hợp", grammarQuestions));
grammarNext.addEventListener("click", () => {
  if (!grammarSession.answered || grammarSession.index >= grammarSession.questions.length) return;
  grammarSession.index++;
  if (grammarSession.index < grammarSession.questions.length) renderGrammarQuestion();
  else showGrammarResult();
});
document.querySelector("#grammar-retry").addEventListener("click", () => startGrammarRound(grammarSession.allQuestions));
retryMissed.addEventListener("click", () => startGrammarRound(grammarSession.missed));

showChapter(0);
