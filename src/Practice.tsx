import { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { X, Check, RotateCcw, Shuffle, Lightbulb } from "lucide-react";
import { catalog, practice, finish } from "./learning";
import { shuffled } from "./questions";
import { useText } from "./i18n";

export type Session = {
  kind: "Ghép nghĩa" | "Xếp chữ" | "Ôn hôm nay" | "Ôn từ yêu thích";
  items: typeof catalog;
};
function scramble(word: string) {
  const mixed = shuffled([...word]).join("");
  return mixed === word ? word.slice(1) + word[0] : mixed;
}
export function game(kind: "Ghép nghĩa" | "Xếp chữ"): Session {
  const seen = new Set<string>();
  const items = shuffled(catalog)
    .filter((w) => {
      if (kind === "Xếp chữ" && !/^[a-z]{4,10}$/.test(w.word)) return false;
      if (seen.has(w.meaning) || seen.has(w.word)) return false;
      seen.add(w.meaning);
      seen.add(w.word);
      return true;
    })
    .slice(0, kind === "Ghép nghĩa" ? 5 : 8);
  return { kind, items };
}
export function Practice({
  session,
  close,
}: {
  session: Session;
  close: () => void;
}) {
  const { tr } = useText();
  const [hint, setHint] = useState(false);
  const [run, setRun] = useState(session);
  const [index, next] = useState(0),
    [score, setScore] = useState(0),
    [show, reveal] = useState(false),
    [input, type] = useState("");
  const [pair, pick] = useState<number[]>([]),
    [done, complete] = useState<number[]>([]),
    [errors, setErrors] = useState<number[]>([]);
  const { kind, items } = run;
  const [right, order] = useState(() => shuffled(items.map((_, i) => i)));
  const [letters, mix] = useState(() => items.map((w) => scramble(w.word)));
  const word = items[index],
    size = items.length,
    isMatch = kind === "Ghép nghĩa",
    isSpelling = kind === "Xếp chữ";
  const correct = word && input.trim().toLowerCase() === word.word;
  function advance(ok: boolean, i = index) {
    setHint(false);
    practice(items[i].id, ok);
    const points = score + Number(ok);
    if (index + 1 === size) finish(tr(kind), points, size);
    setScore(points);
    next(index + 1);
    type("");
    reveal(false);
  }
  function match(i: number) {
    const left = i < size;
    if (pair.length !== 1 || pair[0] < size === left) {
      pick([i]);
      return;
    }
    const a = pair[0] % size,
      b = i % size;
    if (a !== b) {
      setErrors([...errors, a, b]);
      pick([pair[0], i]);
      return;
    }
    complete([...done, a]);
    pick([]);
    advance(!errors.includes(a), a);
  }
  function again() {
    const r =
      kind === "Ghép nghĩa" || kind === "Xếp chữ" ? game(kind) : session;
    setRun(r);
    next(0);
    setScore(0);
    pick([]);
    complete([]);
    setErrors([]);
    order(shuffled(r.items.map((_, i) => i)));
    mix(r.items.map((w) => scramble(w.word)));
  }
  return (
    <Dialog.Root
      open
      onOpenChange={(v) => {
        if (!v) close();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="shade" />
        <Dialog.Content
          className="modal panel session"
          aria-describedby={undefined}
        >
          <div className="row">
            <Dialog.Title>{tr(kind)}</Dialog.Title>
            <Dialog.Close aria-label={tr("Đóng")}>
              <X />
            </Dialog.Close>
          </div>
          <progress max={size} value={index} aria-label={tr("Tiến độ học")} />
          {!word ? (
            <>
              <h2 role="status">
                {tr("Kết quả")} · {score}/{size}
              </h2>
              <div className="row mt-4">
                <button onClick={again}>
                  <RotateCcw />
                  {tr("Chơi lại")}
                </button>
                <Dialog.Close className="primary">
                  {tr("Hoàn thành")}
                </Dialog.Close>
              </div>
            </>
          ) : isMatch ? (
            <>
              <p>{tr("Chọn từ và nghĩa tương ứng.")}</p>
              <div className="pair-board">
                {items.map((_, row) =>
                  [row, right[row] + size].map((i) => {
                    const id = i % size,
                      ok = done.includes(id);
                    return (
                      <button
                        key={i}
                        disabled={ok}
                        aria-pressed={pair.includes(i)}
                        className={
                          ok
                            ? "good"
                            : pair.includes(i)
                              ? pair.length === 2
                                ? "bad"
                                : "active"
                              : ""
                        }
                        onClick={() => match(i)}
                      >
                        {ok && <Check />}
                        {i < size ? items[id].word : items[id].meaning}
                      </button>
                    );
                  }),
                )}
              </div>
              <p role="status">
                {pair.length === 2 ? tr("Chưa khớp") : index + " / " + size}
              </p>
            </>
          ) : (
            <>
              <div className="row sub">
                {index + 1} / {size}
              </div>
              {isSpelling ? (
                <form
                  key={index}
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!input.trim()) return;
                    if (show) advance(correct);
                    else reveal(true);
                  }}
                >
                  <p>{tr("Sắp xếp các chữ cái để tìm từ đúng.")}</p>
                  <h2 className="letters">
                    {[...letters[index]].map((letter, i) => (
                      <span key={i}>{letter}</span>
                    ))}
                  </h2>
                  <div className="game-tools">
                    <button
                      type="button"
                      disabled={show}
                      onClick={() =>
                        mix(
                          letters.map((s, i) =>
                            i === index ? scramble(s) : s,
                          ),
                        )
                      }
                    >
                      <Shuffle />
                      {tr("Xáo trộn")}
                    </button>
                    <button
                      type="button"
                      disabled={show}
                      aria-pressed={hint}
                      onClick={() => setHint(!hint)}
                    >
                      <Lightbulb />
                      {hint ? word.word[0] + "…" : tr("Gợi ý")}
                    </button>
                  </div>
                  <p lang="vi">{word.meaning}</p>
                  <input
                    autoFocus
                    autoComplete="off"
                    spellCheck={false}
                    placeholder={tr("Nhập từ")}
                    aria-label={tr("Nhập từ")}
                    value={input}
                    readOnly={show}
                    onChange={(e) => type(e.target.value)}
                  />
                  {show && (
                    <p role="status">
                      {correct
                        ? tr("Chính xác!")
                        : tr("Đáp án đúng là") + " " + word.word}
                    </p>
                  )}
                  <button className="primary mt-4" disabled={!input.trim()}>
                    {show ? tr("Tiếp theo") : tr("Kiểm tra")}
                  </button>
                </form>
              ) : (
                <>
                  <h2 className="review-word" lang="en">
                    {word.word}
                  </h2>
                  {!show ? (
                    <button
                      className="primary mx-auto"
                      onClick={() => reveal(true)}
                    >
                      {tr("Xem đáp án")}
                    </button>
                  ) : (
                    <>
                      <h3 lang="vi">{word.meaning}</h3>
                      <p lang="en">{word.example}</p>
                      <div className="row">
                        <button onClick={() => advance(false)}>
                          {tr("Chưa nhớ")}
                        </button>
                        <button
                          className="primary"
                          onClick={() => advance(true)}
                        >
                          {tr("Đã nhớ")}
                        </button>
                      </div>
                    </>
                  )}
                </>
              )}
            </>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
