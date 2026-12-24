import { mark, star, useLearning } from "./learning";
import { lazy, Suspense, useRef } from "react";
const Dashboard = lazy(() =>
  import("./Dashboard").then((m) => ({ default: m.Dashboard })),
);
import {
  useText,
  type Phrase,
  topicLabel,
  quizPrompt,
  ruleHeading,
  wordType,
} from "./i18n";
import logo from "./logo.svg";
import { Landscape } from "./Landscape";
import * as Dialog from "@radix-ui/react-dialog";
import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Maximize2,
  Minimize2,
  ChevronDown,
  ChevronUp,
  Bookmark,
  Heart,
  LayoutDashboard,
  BookOpen,
  Layers,
  Check,
  Volume2,
  ArrowLeft,
  ArrowRight,
  Sparkles,
  Search,
  Headphones,
  PenLine,
  Languages,
  Moon,
  Sun,
  ChartNoAxesColumn,
  CircleCheck,
  ChevronRight,
  X,
  Trophy,
} from "lucide-react";
import { motion, MotionConfig } from "motion/react";
import {
  grammarChapters,
  grammarPracticeQuestions,
  grammarPdfQuestions,
} from "./grammar-data";
import { vocabularyDecks } from "./vocabulary";
import { makeQuestion, shuffled } from "./questions";
import { play, stop, useTutor, type Round } from "./store";
import { Quiz } from "./Quiz";
import { Tutor } from "./Tutor";
import "./style.css";

const decks: Record<
  string,
  {
    word: string;
    type: string;
    meaning: string;
    example: string;
    translation?: string;
    level?: string;
    pronunciation?: string;
  }[]
> = vocabularyDecks;
const grammarQuestions = [...grammarPdfQuestions, ...grammarPracticeQuestions];
const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replaceAll("đ", "d")
    .trim();
const pending = new Map<string, Set<string>>();
function read(deck: string) {
  const key = "vocaprep." + deck + ".learned";
  try {
    const list =
      pending.get(key) ??
      new Set(JSON.parse(localStorage.getItem(key) ?? "[]"));
    return new Set(
      decks[deck].filter((x) => list.has(x.word)).map((x) => x.word),
    );
  } catch {
    return new Set<string>();
  }
}
function preference(key: string) {
  try {
    return localStorage.getItem("toeic." + key);
  } catch {
    return null;
  }
}
function remember(key: string, value: string) {
  try {
    localStorage.setItem("toeic." + key, value);
  } catch {
    /* Storage is optional. */
  }
}
function initialDeck() {
  const saved = preference("deck");
  return saved && Object.hasOwn(decks, saved) ? saved : "test2";
}
type DeckProps = { deck: string; change: (d: string) => void };
function StudyProgress({ deck, change }: DeckProps) {
  const { tr } = useText();
  const [open, setOpen] = useState(false);
  const rows = open
    ? Object.entries(decks).map(([id, items]) => ({
        id,
        total: items.length,
        count: read(id).size,
      }))
    : [];
  const total = rows.reduce((sum, row) => sum + row.total, 0);
  const count = rows.reduce((sum, row) => sum + row.count, 0);
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger className="overview" aria-label={tr("Tiến độ học")}>
        <ChartNoAxesColumn />
        <span>{tr("Tiến độ học")}</span>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="shade" />
        <Dialog.Content className="modal panel progress-sheet">
          <div className="row">
            <Dialog.Title>{tr("Tiến độ học")}</Dialog.Title>
            <Dialog.Close aria-label={tr("Đóng")}>
              <X />
            </Dialog.Close>
          </div>
          <Dialog.Description>
            {tr("Đã thuộc")}{" "}
            <strong>
              {count} / {total}
            </strong>{" "}
            · {tr("Hoàn thành")}{" "}
            {rows.filter((x) => x.count === x.total).length}/{rows.length}
          </Dialog.Description>
          <div className="deck-grid">
            {rows.map(({ id, total, count }, i) => (
              <Dialog.Close
                key={id}
                aria-current={deck === id}
                onClick={() => change(id)}
              >
                <span>
                  {tr("Bộ")} {i + 1}
                </span>
                <small>
                  {count}/{total}
                </small>
                {count === total ? (
                  <CircleCheck aria-label={tr("Hoàn thành")} />
                ) : (
                  <ChevronRight aria-hidden="true" />
                )}
                <progress aria-hidden="true" max={total} value={count} />
              </Dialog.Close>
            ))}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
type Props = { start: (r: Round) => void };
function Vocabulary({ start, deck, change }: DeckProps & Props) {
  const { lang, tr } = useText();
  const words = decks[deck],
    key = "vocaprep." + deck + ".learned";
  const [known, setKnown] = useState(() => read(deck)),
    [index, go] = useState(() => {
      const saved = preference("position." + deck);
      return Math.max(
        0,
        words.findIndex((w) => w.word === saved),
      );
    }),
    [query, search] = useState(""),
    [filter, setFilter] = useState(0),
    [visible, reveal] = useState(false),
    [translated, translate] = useState(false),
    [error, report] = useState<Phrase | "">("");
  const entry = words[index],
    learned = known.has(entry.word);
  const id = deck + ":" + index;
  const stars = useLearning((s) => s.data.stars),
    saved = stars.includes(id);
  const [focus, setFocus] = useState(false);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const ask = useTutor((s) => s.ask);
  useEffect(() => {
    remember("deck", deck);
    remember("position." + deck, entry.word);
  }, [deck, entry.word]);
  const matches = words
    .map((item, i) => ({ ...item, i }))
    .filter(
      (x) =>
        (filter === 3
          ? stars.includes(deck + ":" + x.i)
          : !filter || known.has(x.word) === (filter === 1)) &&
        normalize(x.word + " " + x.meaning).includes(normalize(query)),
    );
  const before = matches.filter((x) => x.i < index).at(-1)?.i;
  const after = matches.find((x) => x.i > index)?.i;
  function step(forward: boolean) {
    const target = forward ? after : before;
    if (target !== undefined) move(target);
  }
  function flip() {
    reveal(!visible);
    translate(false);
  }
  function move(i: number) {
    if (i < 0 || i >= words.length) return;
    stop();
    go(i);
    translate(false);
    reveal(false);
    report("");
  }
  useEffect(() => {
    function arrows(e: KeyboardEvent) {
      if (!document.querySelector("[role=dialog]")) {
        if (e.key === "Escape") setFocus(false);
        if (e.code === "Space" && !e.repeat && e.target === document.body) {
          e.preventDefault();
          flip();
        }
      }
      if (
        document.querySelector("[role=dialog]") ||
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLSelectElement ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey
      )
        return;
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        step(e.key === "ArrowRight");
      }
    }
    window.addEventListener("keydown", arrows);
    const active = document.querySelector<HTMLElement>(".words .active");
    if (active) {
      const box = active.parentElement!;
      if (
        active.offsetTop < box.scrollTop ||
        active.offsetTop + active.offsetHeight >
          box.scrollTop + box.clientHeight
      )
        box.scrollTop = active.offsetTop;
    }
    return () => window.removeEventListener("keydown", arrows);
  }, [index, before, after, visible, filter, query]);
  useEffect(() => {
    const sync = () => setKnown(read(deck));
    window.addEventListener("storage", sync);
    return () => {
      stop();
      window.removeEventListener("storage", sync);
    };
  }, [deck]);
  function toggle() {
    const next = read(deck);
    if (learned) next.delete(entry.word);
    else next.add(entry.word);
    setKnown(next);
    mark(id, !learned);
    try {
      localStorage.setItem(key, JSON.stringify([...next]));
      pending.delete(key);
    } catch {
      pending.set(key, next);
      report("Tiến độ chỉ được lưu tạm trong trang này.");
    }
  }
  function quiz(mode: "meaning" | "listening" | "cloze", title: string) {
    stop();
    const questions = shuffled(words)
      .map((x) => makeQuestion(x, words, mode))
      .filter((q) => q.prompt && q.options.length === 4)
      .map((q) => ({
        prompt: quizPrompt(mode, q.prompt, lang),
        options: q.options,
        mode,
        wordId: deck + ":" + words.indexOf(q.entry),
        answer: q.options.indexOf(q.answer),
        audio: mode === "listening" ? q.entry.word : undefined,
        explanation:
          q.entry.word + " · " + q.entry.meaning + " — " + q.entry.example,
      }));
    if (questions.length) start({ title, questions });
    else report("Bộ này chưa đủ dữ liệu để kiểm tra.");
  }
  return (
    <>
      <header className="row study-heading">
        <h1>{tr("Từ vựng TOEIC")}</h1>
        <div className="deck-tools">
          <button
            className="focus-trigger"
            aria-pressed={focus}
            aria-label={tr(focus ? "Thoát tập trung" : "Tập trung")}
            onClick={() => setFocus(!focus)}
          >
            {focus ? <Minimize2 /> : <Maximize2 />}
            <span>{tr(focus ? "Thoát tập trung" : "Tập trung")}</span>
          </button>
          <StudyProgress deck={deck} change={change} />
          <select
            aria-label={tr("Bộ từ vựng")}
            value={deck}
            onChange={(e) => change(e.target.value)}
          >
            {Object.keys(decks).map((d, i) => (
              <option key={d} value={d}>
                {tr("Bộ")} {i + 1}
              </option>
            ))}
          </select>
        </div>
      </header>
      <div className={focus ? "layout focused" : "layout"}>
        <div>
          <section className="panel study">
            <div className="row sub">
              <span>
                {tr("Đã thuộc")}{" "}
                <b>
                  {known.size} / {words.length}
                </b>
              </span>
              <b className="completion">
                {known.size === words.length && (
                  <Trophy aria-label={tr("Hoàn thành")} />
                )}
                {Math.round((100 * known.size) / words.length)}%
              </b>
            </div>
            <progress
              aria-label={tr("Tiến độ học")}
              max={words.length}
              value={known.size}
            />
            {(filter !== 0 || query) && (
              <button
                className="reset-filter"
                onClick={() => {
                  search("");
                  setFilter(0);
                }}
              >
                <X />
                {tr("Bỏ lọc")} · {matches.length}/{words.length}
              </button>
            )}
            <div
              className="face"
              onTouchStart={(e) => {
                const t = e.touches[0];
                touch.current =
                  e.touches.length === 1 &&
                  !(e.target as Element).closest("button")
                    ? { x: t.clientX, y: t.clientY }
                    : null;
              }}
              onTouchEnd={(e) => {
                if (!touch.current) return;
                const t = e.changedTouches[0],
                  dx = t.clientX - touch.current.x,
                  dy = t.clientY - touch.current.y;
                touch.current = null;
                if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy))
                  step(dx < 0);
              }}
            >
              <Landscape />
              <button
                className="save-word"
                aria-pressed={saved}
                aria-label={tr(saved ? "Bỏ yêu thích" : "Lưu từ")}
                onClick={() => star(id)}
              >
                <Heart />
              </button>
              <div className="row">
                <span className="tag">
                  {wordType(entry.type, lang)} {entry.level}
                </span>
                <span className="sub">
                  <span className="card-label">{tr("Thẻ")}</span> {index + 1}/
                  {words.length}
                </span>
              </div>
              <motion.div
                className="center"
                key={index}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <div className="flex items-center justify-center gap-3 flex-wrap">
                  <h2 lang="en" aria-live="polite">
                    {entry.word}
                  </h2>
                  <button
                    className="sound"
                    aria-label={tr("Nghe phát âm")}
                    onClick={() => play(entry.word, report)}
                  >
                    <Volume2 />
                  </button>
                </div>
                {entry.pronunciation && <p>/{entry.pronunciation}/</p>}
                <button
                  className="reveal"
                  aria-expanded={visible}
                  onClick={flip}
                >
                  {visible ? tr("Ẩn nghĩa và ví dụ") : tr("Xem nghĩa và ví dụ")}
                  {visible ? <ChevronUp /> : <ChevronDown />}
                </button>
                {visible && (
                  <div className="answer">
                    <h3 lang="vi">{entry.meaning}</h3>
                    <p lang="en">{entry.example}</p>
                    <div className="flex justify-center flex-wrap gap-2">
                      <button onClick={() => play(entry.word, report, deck)}>
                        <Volume2 />
                        {tr("Nghe ví dụ")}
                      </button>
                      {entry.translation && (
                        <button onClick={() => translate(!translated)}>
                          {translated ? tr("Ẩn bản dịch") : tr("Hiện bản dịch")}
                        </button>
                      )}
                    </div>
                    {translated && <p lang="vi">{entry.translation}</p>}
                  </div>
                )}
              </motion.div>
              <button
                className="ask"
                onClick={() =>
                  ask(
                    entry.word + " · " + entry.meaning + " • " + entry.example,
                  )
                }
              >
                <Sparkles />
                {tr("Hỏi AI")}
              </button>
            </div>
            <div className="row controls">
              <button
                aria-label={tr("Từ trước")}
                aria-keyshortcuts="ArrowLeft"
                disabled={before === undefined}
                onClick={() => step(false)}
              >
                <ArrowLeft />
                <span>{tr("Từ trước")}</span>
              </button>
              <button
                aria-pressed={learned}
                className={learned ? "good" : ""}
                onClick={toggle}
              >
                <Check />
                {tr("Đã thuộc")}
              </button>
              <button
                aria-label={tr("Từ sau")}
                aria-keyshortcuts="ArrowRight"
                className="primary"
                disabled={after === undefined}
                onClick={() => step(true)}
              >
                <span>{tr("Từ sau")}</span>
                <ArrowRight />
              </button>
            </div>
            {error && <p role="alert">{tr(error)}</p>}
            {focus && (
              <div className="key-guide">
                <kbd>←</kbd>
                <kbd>→</kbd>
                {tr("Chuyển thẻ")}
                <kbd>Space</kbd>
                {tr("Hiện hoặc ẩn nghĩa")}
                <kbd>Esc</kbd>
                {tr("Thoát tập trung")}
              </div>
            )}
          </section>
          <div className="row practice">
            <h3>{tr("Kiểm tra từ vựng")}</h3>
            <button
              className="jump"
              onClick={() => document.getElementById("word-search")?.focus()}
            >
              <Search />
              {tr("Tìm từ")}
            </button>
          </div>
          <div className="modes">
            {(
              [
                ["meaning", "Chọn nghĩa", Languages],
                ["cloze", "Điền từ", PenLine],
                ["listening", "Nghe và chọn từ", Headphones],
              ] as const
            ).map(([mode, title, Icon]) => (
              <button key={mode} onClick={() => quiz(mode, tr(title))}>
                <Icon />
                {tr(title)}
              </button>
            ))}
          </div>
        </div>
        <aside className="panel">
          <div className="row">
            <h3>{tr("Danh sách từ")}</h3>
            <span className="tag" role="status">
              {matches.length}
              {lang === "vi"
                ? " từ"
                : lang === "ja"
                  ? "語"
                  : matches.length === 1
                    ? " word"
                    : " words"}
            </span>
          </div>
          <label className="search">
            <Search />
            <input
              aria-label={tr("Tìm từ hoặc nghĩa")}
              id="word-search"
              type="search"
              placeholder={tr("Tìm từ hoặc nghĩa…")}
              value={query}
              onChange={(e) => search(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && matches.length) move(matches[0].i);
              }}
            />
          </label>
          <div className="tabs">
            {(["Tất cả", "Đã thuộc", "Chưa thuộc", "Yêu thích"] as const).map(
              (x, i) => (
                <button
                  key={i}
                  aria-pressed={filter === i}
                  aria-label={tr(x)}
                  onClick={() => setFilter(i)}
                >
                  {i === 3 ? <Heart /> : tr(x)}
                </button>
              ),
            )}
          </div>
          <div className="words" key={query + filter}>
            {matches.map((x) => (
              <button
                className={index === x.i ? "active" : ""}
                aria-current={index === x.i}
                key={x.i}
                onClick={() => {
                  move(x.i);
                  if (innerWidth <= 850)
                    document.querySelector(".study")?.scrollIntoView();
                }}
              >
                <small>{String(x.i + 1).padStart(2, "0")}</small>
                <span lang="en">{x.word}</span>
                {stars.includes(deck + ":" + x.i) && (
                  <Heart className="starred" />
                )}
                {known.has(x.word) && <Check className="ml-auto" />}
              </button>
            ))}
            {!matches.length && (
              <>
                <p>
                  {tr(
                    filter === 3 && !query
                      ? "Nhấn biểu tượng tim trên thẻ để lưu từ."
                      : "Không có từ phù hợp.",
                  )}
                </p>
                <button
                  onClick={() => {
                    search("");
                    setFilter(0);
                  }}
                >
                  {tr("Xem tất cả từ")}
                </button>
              </>
            )}
          </div>
        </aside>
      </div>
    </>
  );
}
function Grammar({ start }: Props) {
  const { lang, tr } = useText();
  function chapterIndex() {
    const target = location.hash.slice(1) || preference("chapter");
    return Math.max(
      0,
      grammarChapters.findIndex((c) => c.id === target),
    );
  }
  const [index, go] = useState(chapterIndex),
    chapter = grammarChapters[index],
    ask = useTutor((s) => s.ask);
  function openChapter(i: number) {
    if (index !== i) {
      history.pushState({}, "", "#" + grammarChapters[i].id);
      go(i);
    }
    document.querySelector<HTMLElement>("article")?.focus();
    document.querySelector("article")?.scrollIntoView({ block: "start" });
  }
  useEffect(() => {
    remember("chapter", chapter.id);
    const back = () => go(chapterIndex());
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, [chapter.id]);
  const questions = grammarQuestions.filter((x) => x.chapter === chapter.id);
  return (
    <>
      <header className="row">
        <h1>{tr("Ngữ pháp TOEIC")}</h1>
        <div className="flex gap-2 flex-wrap">
          <button
            onClick={() =>
              start({
                title: tr("Bài tập PDF"),
                questions: grammarPdfQuestions,
              })
            }
          >
            {tr("Bài tập PDF")}
          </button>
          <button
            className="primary"
            onClick={() =>
              start({
                title: tr("Kiểm tra tổng hợp"),
                questions: grammarQuestions,
              })
            }
          >
            {tr("Kiểm tra tổng hợp")}
          </button>
        </div>
      </header>
      <div className="layout grammar">
        <aside className="panel">
          <h3>{tr("Chủ điểm")}</h3>
          <div className="words">
            {grammarChapters.map((c, i) => (
              <button
                className={index === i ? "active" : ""}
                key={c.id}
                aria-current={index === i ? "page" : undefined}
                onClick={() => {
                  openChapter(i);
                }}
              >
                <small>{i + 1}</small>
                {topicLabel(c, lang)}
              </button>
            ))}
          </div>
        </aside>
        <article className="panel" tabIndex={-1}>
          <h2>{topicLabel(chapter, lang)}</h2>
          <p lang="vi">{chapter.summary}</p>
          <div className="flex flex-wrap gap-2">
            <button
              className="primary"
              onClick={() =>
                start({ title: topicLabel(chapter, lang), questions })
              }
            >
              {tr("Kiểm tra chương")} · {questions.length}
            </button>
            <button
              onClick={() =>
                ask(topicLabel(chapter, lang) + " • " + chapter.summary)
              }
            >
              <Sparkles />
              {tr("Hỏi AI")}
            </button>
          </div>
          <details className="chapter-menu">
            <summary>
              <Bookmark />
              {tr("Trong chương này")} · {chapter.rules.length}
            </summary>
            {chapter.rules.map((r, i) => (
              <button
                key={r.title}
                onClick={() => document.getElementById("rule-" + i)?.focus()}
              >
                {ruleHeading(r.title, lang)}
              </button>
            ))}
          </details>
          {chapter.rules.map((r, i) => (
            <section lang="vi" key={r.title}>
              <h3 lang={lang} tabIndex={-1} id={"rule-" + i}>
                {ruleHeading(r.title, lang)}
              </h3>
              <strong>{r.pattern}</strong>
              <p>{r.explanation}</p>
              <blockquote>
                <span lang="en">{r.example}</span>
                <br />
                <span className="sub">{r.translation}</span>
              </blockquote>
            </section>
          ))}
          <div className="chapter-pager">
            <button disabled={!index} onClick={() => openChapter(index - 1)}>
              <ArrowLeft />
              {tr("Chương trước")}
            </button>
            <button
              disabled={index === grammarChapters.length - 1}
              onClick={() => openChapter(index + 1)}
            >
              {tr("Chương sau")}
              <ArrowRight />
            </button>
          </div>
        </article>
      </div>
    </>
  );
}
function App() {
  const [overview, showOverview] = useState(location.hash === "#overview");
  const unsaved = useLearning((s) => s.unsaved);
  const { lang, tr, choose } = useText();
  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = "TOEIC Master · " + tr("Luyện thi TOEIC");
  }, [lang]);
  const [grammar, setPage] = useState(
      location.pathname.endsWith("grammar.html"),
    ),
    [deck, change] = useState(initialDeck),
    [round, start] = useState<Round>(),
    [dark, theme] = useState(() => preference("theme") === "dark");
  useEffect(() => remember("theme", dark ? "dark" : "light"), [dark]);
  const ask = useTutor((s) => s.ask);
  useEffect(() => {
    const back = () => {
      start(undefined);
      useTutor.getState().close();
      setPage(location.pathname.endsWith("grammar.html"));
      showOverview(location.hash === "#overview");
    };
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, []);
  return (
    <div className={dark ? "app dark" : "app"}>
      <a
        href="#lesson"
        className="skip"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById("lesson")?.focus();
        }}
      >
        {tr("Đến bài học")}
      </a>
      <nav>
        <div className="row wrap">
          <b className="brand">
            <img src={logo} width="38" height="38" alt="" />
            TOEIC Master
          </b>
          <div className="tabs">
            {(["Từ vựng", "Ngữ pháp", "Tổng quan"] as const).map((t, i) => (
              <button
                key={t}
                aria-pressed={(overview ? 2 : Number(grammar)) === i}
                onClick={() => {
                  if ((overview ? 2 : Number(grammar)) !== i) {
                    history.pushState(
                      {},
                      "",
                      i === 2
                        ? "index.html#overview"
                        : i
                          ? "grammar.html"
                          : "index.html",
                    );
                    setPage(i === 1);
                    showOverview(i === 2);
                    document.querySelector(".app")?.scrollTo(0, 0);
                  }
                }}
              >
                {i === 2 ? <LayoutDashboard /> : i ? <BookOpen /> : <Layers />}
                {tr(t)}
              </button>
            ))}
          </div>
          <div className="tools">
            <select
              className="language"
              aria-label={tr("Ngôn ngữ")}
              value={lang}
              onChange={(e) => choose(e.target.value as typeof lang)}
            >
              <option value="vi" lang="vi">
                Tiếng Việt
              </option>
              <option value="en" lang="en">
                English
              </option>
              <option value="ja" lang="ja">
                日本語
              </option>
            </select>
            <button
              aria-label={tr("Đổi giao diện")}
              aria-pressed={dark}
              onClick={() => theme(!dark)}
            >
              {dark ? <Sun /> : <Moon />}
            </button>
          </div>
        </div>
      </nav>
      <main className="wrap" id="lesson" tabIndex={-1}>
        {unsaved && (
          <p role="alert">{tr("Tiến độ chỉ được lưu tạm trong trang này.")}</p>
        )}
        {overview ? (
          <Suspense fallback={<progress aria-label={tr("Tổng quan")} />}>
            <Dashboard
              learned={Object.keys(decks).reduce(
                (n, id) => n + read(id).size,
                0,
              )}
              start={start}
              resume={() => {
                history.pushState({}, "", "index.html");
                showOverview(false);
                document.querySelector(".app")?.scrollTo(0, 0);
                setPage(false);
              }}
            />
          </Suspense>
        ) : grammar ? (
          <Grammar start={start} />
        ) : (
          <Vocabulary key={deck} deck={deck} change={change} start={start} />
        )}
      </main>
      {round && <Quiz round={round} close={() => start(undefined)} />}
      <button
        aria-label={tr("Trợ lý AI")}
        className="assistant primary"
        aria-haspopup="dialog"
        onClick={() => ask("")}
      >
        <Sparkles />
        <span>{tr("Trợ lý AI")}</span>
      </button>
      <Tutor />
    </div>
  );
}
createRoot(document.getElementById("root")!).render(
  <MotionConfig reducedMotion="user">
    <App />
  </MotionConfig>,
);
