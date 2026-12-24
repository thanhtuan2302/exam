import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  GraduationCap,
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
type Props = { start: (r: Round) => void };
function Vocabulary({
  start,
  deck,
  change,
}: { deck: string; change: (d: string) => void } & Props) {
  const words = decks[deck],
    key = "vocaprep." + deck + ".learned";
  const [known, setKnown] = useState(() => read(deck)),
    [index, go] = useState(0),
    [query, search] = useState(""),
    [filter, setFilter] = useState(0),
    [visible, reveal] = useState(false),
    [translated, translate] = useState(false),
    [error, report] = useState("");
  const entry = words[index],
    learned = known.has(entry.word);
  const ask = useTutor((s) => s.ask);
  const matches = words
    .map((item, i) => ({ ...item, i }))
    .filter(
      (x) =>
        (!filter || known.has(x.word) === (filter === 1)) &&
        normalize(x.word + " " + x.meaning).includes(normalize(query)),
    );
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
        move(index + (e.key === "ArrowLeft" ? -1 : 1));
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
  }, [index]);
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
    try {
      localStorage.setItem(key, JSON.stringify([...next]));
      pending.delete(key);
    } catch {
      pending.set(key, next);
      report("Tiến độ chỉ được lưu tạm trong trang này.");
    }
  }
  function quiz(mode: string, title: string) {
    stop();
    const questions = shuffled(words)
      .map((x) => makeQuestion(x, words, mode))
      .filter((q) => q.prompt && q.options.length === 4)
      .map((q) => ({
        prompt: mode === "meaning" ? q.prompt + " có nghĩa là gì?" : q.prompt,
        options: q.options,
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
      <header className="row">
        <h1>Từ vựng TOEIC</h1>
        <select
          aria-label="Bộ từ vựng"
          value={deck}
          onChange={(e) => change(e.target.value)}
        >
          {Object.keys(decks).map((d, i) => (
            <option key={d} value={d}>
              Test {i + 1}
            </option>
          ))}
        </select>
      </header>
      <div className="layout">
        <div>
          <section className="panel study">
            <div className="row sub">
              <span>
                Đã thuộc{" "}
                <b>
                  {known.size} / {words.length}
                </b>{" "}
                từ
              </span>
              <b>{Math.round((100 * known.size) / words.length)}%</b>
            </div>
            <progress max={words.length} value={known.size} />
            <div className="face">
              <div className="row">
                <span className="tag">
                  {entry.type} {entry.level}
                </span>
                <span className="sub">
                  {index + 1} / {words.length}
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
                    aria-label="Nghe phát âm"
                    onClick={() => play(entry.word, report)}
                  >
                    <Volume2 />
                  </button>
                </div>
                {entry.pronunciation && <p>/{entry.pronunciation}/</p>}
                <button
                  className="reveal"
                  aria-expanded={visible}
                  onClick={() => {
                    reveal(!visible);
                    translate(false);
                  }}
                >
                  {visible ? "Ẩn nghĩa và ví dụ" : "Xem nghĩa và ví dụ"}
                </button>
                {visible && (
                  <div className="answer">
                    <h3>{entry.meaning}</h3>
                    <p>{entry.example}</p>
                    <div className="flex justify-center flex-wrap gap-2">
                      <button onClick={() => play(entry.word, report, deck)}>
                        <Volume2 />
                        Nghe ví dụ
                      </button>
                      {entry.translation && (
                        <button onClick={() => translate(!translated)}>
                          {translated ? "Ẩn" : "Hiện"} bản dịch
                        </button>
                      )}
                    </div>
                    {translated && <p>{entry.translation}</p>}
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
                Hỏi AI
              </button>
            </div>
            <div className="row controls">
              <button
                aria-label="Từ trước"
                disabled={!index}
                onClick={() => move(index - 1)}
              >
                <ArrowLeft />
                <span>Từ trước</span>
              </button>
              <button
                aria-pressed={learned}
                className={learned ? "good" : ""}
                onClick={toggle}
              >
                <Check />
                Đã thuộc
              </button>
              <button
                aria-label="Từ sau"
                className="primary"
                disabled={index === words.length - 1}
                onClick={() => move(index + 1)}
              >
                <span>Từ sau</span>
                <ArrowRight />
              </button>
            </div>
            {error && <p role="alert">{error}</p>}
          </section>
          <h3 className="mt-5 mb-3">Kiểm tra từ vựng</h3>
          <div className="modes">
            {(
              [
                ["meaning", "Chọn nghĩa", Languages],
                ["cloze", "Điền từ", PenLine],
                ["listening", "Nghe và chọn từ", Headphones],
              ] as const
            ).map(([mode, title, Icon]) => (
              <button key={mode} onClick={() => quiz(mode, title)}>
                <Icon />
                {title}
              </button>
            ))}
          </div>
        </div>
        <aside className="panel">
          <div className="row">
            <h3>Danh sách từ</h3>
            <span className="tag" role="status">
              {matches.length} từ
            </span>
          </div>
          <label className="search">
            <Search />
            <input
              type="search"
              placeholder="Tìm từ hoặc nghĩa…"
              value={query}
              onChange={(e) => search(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && matches.length) move(matches[0].i);
              }}
            />
          </label>
          <div className="tabs">
            {["Tất cả", "Đã thuộc", "Chưa thuộc"].map((x, i) => (
              <button
                key={i}
                aria-pressed={filter === i}
                onClick={() => setFilter(i)}
              >
                {x}
              </button>
            ))}
          </div>
          <div className="words" key={query + filter}>
            {matches.map((x) => (
              <button
                className={index === x.i ? "active" : ""}
                key={x.i}
                onClick={() => {
                  move(x.i);
                  if (innerWidth < 800)
                    document.querySelector(".study")?.scrollIntoView();
                }}
              >
                <small>{String(x.i + 1).padStart(2, "0")}</small>
                {x.word}
                {known.has(x.word) && <Check className="ml-auto" />}
              </button>
            ))}
            {!matches.length && (
              <>
                <p>Không có từ phù hợp.</p>
                <button
                  onClick={() => {
                    search("");
                    setFilter(0);
                  }}
                >
                  Xem tất cả từ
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
  const [index, go] = useState(0),
    chapter = grammarChapters[index],
    ask = useTutor((s) => s.ask);
  const questions = grammarQuestions.filter((x) => x.chapter === chapter.id);
  return (
    <>
      <header className="row">
        <h1>Ngữ pháp TOEIC</h1>
        <div className="flex gap-2 flex-wrap">
          <button
            onClick={() =>
              start({ title: "Bài tập PDF", questions: grammarPdfQuestions })
            }
          >
            Bài tập PDF
          </button>
          <button
            className="primary"
            onClick={() =>
              start({ title: "Kiểm tra tổng hợp", questions: grammarQuestions })
            }
          >
            Kiểm tra tổng hợp
          </button>
        </div>
      </header>
      <div className="layout grammar">
        <aside className="panel">
          <h3>Chủ điểm</h3>
          <div className="words">
            {grammarChapters.map((c, i) => (
              <button
                className={index === i ? "active" : ""}
                key={c.id}
                onClick={() => {
                  go(i);
                  document.querySelector("article")?.scrollIntoView();
                }}
              >
                <small>{i + 1}</small>
                {c.title}
              </button>
            ))}
          </div>
        </aside>
        <article className="panel">
          <h2>{chapter.title}</h2>
          <p>{chapter.summary}</p>
          <div className="flex flex-wrap gap-2">
            <button
              className="primary"
              onClick={() => start({ title: chapter.title, questions })}
            >
              Kiểm tra chương · {questions.length} câu
            </button>
            <button
              onClick={() => ask(chapter.title + " • " + chapter.summary)}
            >
              <Sparkles />
              Hỏi AI
            </button>
          </div>
          {chapter.rules.map((r) => (
            <section key={r.title}>
              <h3>{r.title}</h3>
              <strong>{r.pattern}</strong>
              <p>{r.explanation}</p>
              <blockquote>
                {r.example}
                <br />
                <span className="sub">{r.translation}</span>
              </blockquote>
            </section>
          ))}
        </article>
      </div>
    </>
  );
}
function App() {
  const [grammar, setPage] = useState(
      location.pathname.endsWith("grammar.html"),
    ),
    [deck, change] = useState("test2"),
    [round, start] = useState<Round>(),
    [dark, theme] = useState(false);
  const ask = useTutor((s) => s.ask);
  useEffect(() => {
    const back = () => {
      start(undefined);
      useTutor.getState().close();
      setPage(location.pathname.endsWith("grammar.html"));
    };
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, []);
  return (
    <div className={dark ? "app dark" : "app"}>
      <nav>
        <div className="row wrap">
          <b className="brand">
            <GraduationCap />
            VocaPrep
          </b>
          <div className="tabs">
            {["Từ vựng", "Ngữ pháp"].map((t, i) => (
              <button
                key={t}
                aria-pressed={grammar === !!i}
                onClick={() => {
                  if (grammar !== !!i) {
                    history.pushState(
                      {},
                      "",
                      i ? "grammar.html" : "index.html",
                    );
                    setPage(!!i);
                  }
                }}
              >
                {i ? <BookOpen /> : <Layers />}
                {t}
              </button>
            ))}
          </div>
          <button aria-label="Đổi giao diện" onClick={() => theme(!dark)}>
            {dark ? <Sun /> : <Moon />}
          </button>
        </div>
      </nav>
      <main className="wrap">
        {grammar ? (
          <Grammar start={start} />
        ) : (
          <Vocabulary key={deck} deck={deck} change={change} start={start} />
        )}
      </main>
      <button className="floating primary" onClick={() => ask("")}>
        <Sparkles />
        Trợ lý AI
      </button>
      {round && <Quiz round={round} close={() => start(undefined)} />}
      <Tutor />
    </div>
  );
}
createRoot(document.getElementById("root")!).render(
  <MotionConfig reducedMotion="user">
    <App />
  </MotionConfig>,
);
