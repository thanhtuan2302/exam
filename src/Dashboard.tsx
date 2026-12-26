import { useState, useRef, useEffect } from "react";
import {
  ArrowRight,
  Flame,
  Heart,
  BookMarked,
  CalendarCheck,
  Download,
  Upload,
  Shuffle,
  SpellCheck,
  Clock3,
  Play,
} from "lucide-react";
import { Analysis } from "./Analysis";
import { useText, historyTitle, quizPrompt } from "./i18n";
import {
  useLearning,
  catalog,
  byId,
  star,
  day,
  update,
  exportData,
  importData,
} from "./learning";
import { Practice, game, type Session } from "./Practice";
import type { Round } from "./store";
import "./dashboard.css";

export function Dashboard({
  learned,
  start,
  resume,
}: {
  learned: number;
  start: (r: Round) => void;
  resume: () => void;
}) {
  const { lang, tr } = useText();
  const d = useLearning((s) => s.data);
  const [tab, select] = useState(0),
    [range, setRange] = useState(7),
    [session, begin] = useState<Session>(),
    [failed, fail] = useState(false);
  const [today, setDay] = useState(day());
  useEffect(() => {
    const id = setInterval(() => setDay(day()), 30000);
    return () => clearInterval(id);
  }, []);
  const file = useRef<HTMLInputElement>(null);
  const mistakes = d.mistakes.map((q) =>
    q.mode && q.mode !== "cloze" && q.wordId
      ? { ...q, prompt: quizPrompt(q.mode, byId.get(q.wordId)!.word, lang) }
      : q,
  );
  const count = d.days[today] || 0;
  let streak = 0;
  while (d.days[day(-streak - (count ? 0 : 1))]) streak++;
  const reviews = Object.entries(d.reviews).sort((a, b) =>
    a[1].date.localeCompare(b[1].date),
  );
  const due = reviews
    .filter(([, r]) => r.date <= today)
    .map(([id]) => byId.get(id)!);
  const stars = d.stars.map((id) => byId.get(id)!);
  const format = new Intl.DateTimeFormat(lang, {
    month: "numeric",
    day: "numeric",
  });
  const dates = Array.from({ length: range }, (_, i) => day(i - range + 1));
  const activeDays = dates.filter((x) => d.days[x]).length;
  const attempts = dates.reduce((n, x) => n + (d.days[x] || 0), 0);
  const peak = Math.max(d.goal, ...dates.map((x) => d.days[x] || 0));
  const correct = d.history.reduce((sum, x) => sum + x.score, 0),
    total = d.history.reduce((sum, x) => sum + x.total, 0);
  const tabs = [
    ["Ôn hôm nay", CalendarCheck, due.length],
    ["Yêu thích", Heart, stars.length],
    ["Sổ tay câu sai", BookMarked, d.mistakes.length],
    ["Lịch sử", Clock3, d.history.length],
  ] as const;
  const list = tab === 1 ? stars : due;
  const next = reviews.find(([, x]) => x.date > today);
  return (
    <div className="dashboard">
      <header className="row">
        <div>
          <h1>{tr("Tổng quan")}</h1>
          <span className="sub">
            {tr("Đã thuộc")}{" "}
            <b>
              {learned} / {catalog.length}
            </b>
          </span>
        </div>
        <div className="row">
          {due.length > 0 && (
            <button
              className="primary"
              onClick={() => begin({ kind: "Ôn hôm nay", items: due })}
            >
              <Play />
              {tr("Ôn tập ngay")} · {due.length}
            </button>
          )}
          <button onClick={resume}>
            {tr("Tiếp tục học")}
            <ArrowRight />
          </button>
        </div>
      </header>
      <div className="daily">
        <section>
          <div className="row">
            <h2>{tr("Mục tiêu hôm nay")}</h2>
            <select
              aria-label={tr("Mục tiêu hôm nay")}
              value={d.goal}
              onChange={(e) =>
                update((data) => {
                  data.goal = Number(e.target.value);
                })
              }
            >
              {[...new Set([5, 10, 15, 20, 30, 50, 100, d.goal])]
                .sort((a, b) => a - b)
                .map((n) => (
                  <option key={n}>{n}</option>
                ))}
            </select>
          </div>
          <div className="today-score">
            <b>{count}</b> / {d.goal} {tr("lượt")}
          </div>
          <progress
            max={d.goal}
            value={Math.min(count, d.goal)}
            aria-label={tr("Mục tiêu hôm nay")}
          />
          <div className="streak">
            <Flame />
            {tr("Ngày liên tiếp")} · {streak}
            {count >= d.goal && <span>{tr("Đã đạt mục tiêu")}</span>}
          </div>
          <p>
            {tr(
              "Mỗi từ mới đánh dấu đã thuộc, mỗi lần trả lời hoặc ôn tập được tính một lượt.",
            )}
          </p>
        </section>
        <section>
          <div className="row">
            <h2>{tr("Hoạt động")}</h2>
            <select
              aria-label={tr("Hoạt động")}
              value={range}
              onChange={(e) => setRange(+e.target.value)}
            >
              <option value={7}>{tr("7 ngày")}</option>
              <option value={30}>{tr("30 ngày")}</option>
            </select>
          </div>
          <div className="activity-summary">
            {tr("Ngày học")}{" "}
            <b>
              {activeDays}/{range}
            </b>{" "}
            · {attempts} {tr("lượt")}
          </div>
          <div className="bars" data-range={range}>
            <i
              aria-hidden="true"
              style={{ bottom: (d.goal / peak) * 88 + "%" }}
            >
              {d.goal}
            </i>
            {dates.map((date, i) => {
              const n = d.days[date] || 0,
                label = format.format(new Date(date + "T12:00:00"));
              return (
                <div
                  key={date}
                  role="img"
                  tabIndex={0}
                  aria-label={label + " · " + n + " " + tr("lượt")}
                >
                  <span style={{ height: Math.max(2, (n / peak) * 88) + "%" }}>
                    {range === 7 && <em>{n}</em>}
                  </span>
                  <small>{range === 7 || i % 7 === 0 ? label : ""}</small>
                  <output>
                    {label} · {n}
                  </output>
                </div>
              );
            })}
          </div>
        </section>
      </div>
      <div className="desk">
        <section className="journal">
          <div className="journal-nav">
            {tabs.map(([t, Icon, n], i) => (
              <button
                key={t}
                aria-pressed={tab === i}
                onClick={() => select(i)}
              >
                <Icon />
                {tr(t)} <small>{n}</small>
              </button>
            ))}
          </div>
          {tab < 2 ? (
            <>
              {tab === 0 && (
                <p>
                  {tr(
                    "Nhớ đúng sẽ ôn lại sau 1, 3, 7, 14, 30 rồi 60 ngày. Từ chưa nhớ được giữ lại hôm nay.",
                  )}
                </p>
              )}
              {list.length ? (
                <>
                  <button
                    className="primary my-4"
                    onClick={() =>
                      begin({
                        kind: tab === 0 ? "Ôn hôm nay" : "Ôn từ yêu thích",
                        items: list,
                      })
                    }
                  >
                    <Play />
                    {tr("Ôn tập")} · {list.length}
                  </button>
                  <div className="log">
                    {list.map((w) => (
                      <div key={w.id} className="line">
                        <small>
                          {tr("Bộ")} {w.deck.slice(4)}
                        </small>
                        <div>
                          <b lang="en">{w.word}</b>
                          <br />
                          {w.meaning}
                        </div>
                        <button
                          aria-pressed={d.stars.includes(w.id)}
                          aria-label={
                            tr(
                              d.stars.includes(w.id)
                                ? "Bỏ yêu thích"
                                : "Lưu từ",
                            ) +
                            " " +
                            w.word
                          }
                          onClick={() => star(w.id)}
                        >
                          <Heart />
                        </button>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <p>
                  {tr(
                    tab === 0
                      ? "Chưa có từ đến hạn."
                      : "Nhấn biểu tượng tim trên thẻ để lưu từ.",
                  )}{" "}
                  {tab === 0 &&
                    next &&
                    tr("Lần ôn tới") +
                      " · " +
                      format.format(new Date(next[1].date + "T12:00:00"))}
                </p>
              )}
            </>
          ) : tab === 2 ? (
            <>
              {d.mistakes.length ? (
                <>
                  <button
                    className="primary my-4"
                    onClick={() =>
                      start({
                        title: tr("Sổ tay câu sai"),
                        questions: mistakes,
                      })
                    }
                  >
                    {tr("Ôn tập")} · {d.mistakes.length}
                  </button>
                  <div className="log">
                    {mistakes.map((q, i) => (
                      <details key={i}>
                        <summary>{q.prompt}</summary>
                        <p>
                          {tr("Đã chọn")} · {q.options[q.wrong]}
                        </p>
                        <b>
                          {tr("Đáp án")} · {q.options[q.answer]}
                        </b>
                        <p>{q.explanation}</p>
                        <Analysis errors={[q]} />
                      </details>
                    ))}
                  </div>
                </>
              ) : (
                <p>{tr("Bạn chưa có câu sai cần ôn.")}</p>
              )}
            </>
          ) : total ? (
            <>
              <p>
                {tr("Chính xác")} · {Math.round((100 * correct) / total)}% (
                {correct}/{total})
              </p>
              <div className="log">
                {d.history.map((h, i) => (
                  <div className="line" key={i}>
                    <div>
                      {historyTitle(h.title, lang)}
                      <br />
                      <small>{new Date(h.time).toLocaleString(lang)}</small>
                    </div>
                    <b>
                      {h.score}/{h.total}
                    </b>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p>{tr("Chưa hoàn thành bài nào.")}</p>
          )}
        </section>
        <div className="extras">
          <h3>{tr("Trò chơi")}</h3>
          <button onClick={() => begin(game("Ghép nghĩa"))}>
            <Shuffle />
            {tr("Ghép nghĩa")}
            <ArrowRight />
          </button>
          <button onClick={() => begin(game("Xếp chữ"))}>
            <SpellCheck />
            {tr("Xếp chữ")}
            <ArrowRight />
          </button>
          <h3>{tr("Sao lưu")}</h3>
          <p>
            {tr(
              "Chỉ lưu trên trình duyệt này. Hãy xuất tệp trước khi đổi thiết bị.",
            )}
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => {
                fail(false);
                try {
                  exportData();
                } catch {
                  fail(true);
                }
              }}
            >
              <Download />
              {tr("Xuất JSON")}
            </button>
            <button onClick={() => file.current?.click()}>
              <Upload />
              {tr("Nhập JSON")}
            </button>
          </div>
          <input
            hidden
            type="file"
            ref={file}
            accept=".json,application/json"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (!f) return;
              fail(false);
              try {
                await importData(
                  f,
                  tr(
                    "Thay thế tiến độ và cài đặt hiện tại bằng dữ liệu trong tệp?",
                  ),
                );
              } catch {
                fail(true);
              }
            }}
          />
          {failed && (
            <p role="alert">
              {tr(
                "Không thể đọc hoặc lưu dữ liệu. Kiểm tra tệp và dung lượng trình duyệt.",
              )}
            </p>
          )}
        </div>
      </div>
      {session && <Practice session={session} close={() => begin(undefined)} />}
    </div>
  );
}
