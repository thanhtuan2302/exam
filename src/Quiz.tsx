import { Analysis } from "./Analysis";
import { finish, recordAnswer } from "./learning";
import { useText, type Phrase } from "./i18n";
import { useState, useEffect, useRef } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { X, Volume2, Sparkles, CircleCheck, CircleX } from "lucide-react";
import { play, stop, useTutor, type Round, type Question } from "./store";
export function Quiz({ round, close }: { round: Round; close: () => void }) {
  const { tr } = useText();
  const [items, setItems] = useState(round.questions),
    [index, setIndex] = useState(0),
    [choice, select] = useState<number>(),
    [missed, setMissed] = useState<Question[]>([]),
    [error, setError] = useState<Phrase | "">("");
  const q = items[index],
    ask = useTutor((s) => s.ask);
  const [answers, setAnswers] = useState<number[]>([]);
  const prompt = useRef<HTMLHeadingElement>(null);
  const advance = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (choice !== undefined) advance.current?.focus();
    else prompt.current?.focus();
  }, [choice, q]);
  useEffect(() => {
    setError("");
    if (q?.audio) play(q.audio, setError);
    return stop;
  }, [q]);
  function reset(list: Question[]) {
    setAnswers([]);
    setItems(list);
    setIndex(0);
    select(undefined);
    setMissed([]);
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
          className="modal panel quiz"
          aria-describedby={undefined}
          onKeyDown={(event) => {
            if (
              choice !== undefined ||
              !q ||
              event.defaultPrevented ||
              event.ctrlKey ||
              event.altKey ||
              event.metaKey ||
              event.repeat ||
              useTutor.getState().open
            )
              return;
            const i = Number(event.key) - 1;
            if (i >= 0 && i < q.options.length) {
              event.preventDefault();
              event.currentTarget
                .querySelectorAll<HTMLButtonElement>(".option")
                [i].click();
            }
          }}
        >
          <div className="row">
            <Dialog.Title>{round.title}</Dialog.Title>
            <Dialog.Close aria-label={tr("Đóng")}>
              <X />
            </Dialog.Close>
          </div>
          {q ? (
            <>
              <div className="row sub">
                <span>
                  {tr("Câu")} {index + 1} / {items.length}
                </span>
                {tr("Đúng")}{" "}
                {index + Number(choice !== undefined) - missed.length}
              </div>
              <progress
                aria-label={tr("Tiến độ kiểm tra")}
                value={index + Number(choice !== undefined)}
                max={items.length}
              />
              <h2 ref={prompt} tabIndex={-1}>
                {q.prompt}
              </h2>
              {q.audio && (
                <button onClick={() => play(q.audio!, setError)}>
                  <Volume2 /> {tr("Nghe lại")}
                </button>
              )}
              {error && <p role="alert">{tr(error)}</p>}
              {q.options.map((o, i) => (
                <button
                  key={i}
                  disabled={choice !== undefined}
                  className={
                    "option " +
                    (choice === undefined
                      ? ""
                      : i === q.answer
                        ? "good"
                        : choice === i
                          ? "bad"
                          : "")
                  }
                  onClick={() => {
                    setAnswers([...answers, i]);
                    recordAnswer(q, i);
                    if (index === items.length - 1)
                      finish(
                        round.title,
                        items.length - missed.length - Number(i !== q.answer),
                        items.length,
                      );
                    select(i);
                    if (i !== q.answer) setMissed([...missed, q]);
                  }}
                >
                  <b>{"ABCD"[i]}</b>
                  {o}
                  {choice !== undefined &&
                    (i === q.answer ? (
                      <CircleCheck
                        className="ml-auto"
                        aria-label={tr("Đúng")}
                      />
                    ) : i === choice ? (
                      <CircleX
                        className="ml-auto"
                        aria-label={tr("Chưa đúng")}
                      />
                    ) : null)}
                </button>
              ))}
              {choice === undefined && (
                <div className="quiz-keys">
                  {tr("Chọn đáp án")}{" "}
                  {q.options.map((_, i) => (
                    <kbd key={i}>{i + 1}</kbd>
                  ))}
                </div>
              )}
              {choice !== undefined && (
                <>
                  <p role="status">
                    <b>
                      {choice === q.answer
                        ? tr("Chính xác!")
                        : tr("Đáp án đúng là") +
                          " " +
                          q.options[q.answer] +
                          "."}
                    </b>{" "}
                    {q.explanation}
                  </p>
                  {choice !== q.answer && (
                    <Analysis errors={[{ ...q, wrong: choice }]} />
                  )}
                  <div className="row">
                    <button
                      onClick={() =>
                        ask(
                          q.prompt +
                            " • " +
                            q.options.join(" / ") +
                            " • " +
                            tr("Đáp án") +
                            ": " +
                            q.options[q.answer] +
                            " • " +
                            q.explanation,
                        )
                      }
                    >
                      <Sparkles /> {tr("Hỏi AI")}
                    </button>
                    <button
                      ref={advance}
                      className="primary"
                      onClick={() => {
                        setIndex(index + 1);
                        select(undefined);
                      }}
                    >
                      {index + 1 === items.length
                        ? tr("Kết quả")
                        : tr("Tiếp theo")}
                    </button>
                  </div>
                </>
              )}
            </>
          ) : (
            <>
              <h2 ref={prompt} tabIndex={-1}>
                {tr("Kết quả")} · {items.length - missed.length} /{" "}
                {items.length}
              </h2>
              <progress
                aria-label={tr("Chính xác")}
                max={items.length}
                value={items.length - missed.length}
              />
              {missed.length > 0 && (
                <Analysis
                  total={items.length}
                  errors={items.flatMap((item, i) =>
                    answers[i] === item.answer
                      ? []
                      : [{ ...item, wrong: answers[i] }],
                  )}
                />
              )}
              <details className="recap">
                <summary>{tr("Xem lại đáp án")}</summary>
                {items.map((item, i) => (
                  <section key={i}>
                    <b>
                      {i + 1}. {item.prompt}
                    </b>
                    {answers[i] !== item.answer && (
                      <p>
                        {tr("Đã chọn")} · {item.options[answers[i]]}
                      </p>
                    )}
                    <p>
                      {tr("Đáp án")} · {item.options[item.answer]}
                    </p>
                    <small>{item.explanation}</small>
                    {answers[i] !== item.answer && (
                      <Analysis errors={[{ ...item, wrong: answers[i] }]} />
                    )}
                  </section>
                ))}
              </details>
              <div className="flex gap-2 flex-wrap">
                <button onClick={() => reset(round.questions)}>
                  {tr("Làm lại toàn bộ")}
                </button>
                {!!missed.length && (
                  <button className="primary" onClick={() => reset(missed)}>
                    {tr("Ôn câu sai")} ({missed.length})
                  </button>
                )}
                <Dialog.Close>{tr("Đổi bài")}</Dialog.Close>
              </div>
            </>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
