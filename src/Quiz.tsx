import { useState, useEffect } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { X, Volume2, Sparkles } from "lucide-react";
import { play, stop, useTutor, type Round, type Question } from "./store";
export function Quiz({ round, close }: { round: Round; close: () => void }) {
  const [items, setItems] = useState(round.questions),
    [index, setIndex] = useState(0),
    [choice, select] = useState<number>(),
    [missed, setMissed] = useState<Question[]>([]),
    [error, setError] = useState("");
  const q = items[index],
    ask = useTutor((s) => s.ask);
  useEffect(() => {
    setError("");
    if (q?.audio) play(q.audio, setError);
    return stop;
  }, [q]);
  function reset(list: Question[]) {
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
        <Dialog.Content className="modal panel" aria-describedby={undefined}>
          <div className="row">
            <Dialog.Title>{round.title}</Dialog.Title>
            <Dialog.Close aria-label="Đóng">
              <X />
            </Dialog.Close>
          </div>
          {q ? (
            <>
              <div className="row sub">
                <span>
                  Câu {index + 1} / {items.length}
                </span>
                Đúng {index + Number(choice !== undefined) - missed.length}
              </div>
              <progress
                value={index + Number(choice !== undefined)}
                max={items.length}
              />
              <h2 aria-live="polite">{q.prompt}</h2>
              {q.audio && (
                <button onClick={() => play(q.audio!, setError)}>
                  <Volume2 /> Nghe lại
                </button>
              )}
              {error}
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
                    select(i);
                    if (i !== q.answer) setMissed([...missed, q]);
                  }}
                >
                  <b>{"ABCD"[i]}</b>
                  {o}
                </button>
              ))}
              {choice !== undefined && (
                <>
                  <p role="status">
                    <b>
                      {choice === q.answer
                        ? "Chính xác!"
                        : "Đáp án đúng là " + q.options[q.answer] + "."}
                    </b>{" "}
                    {q.explanation}
                  </p>
                  <div className="row">
                    <button
                      onClick={() =>
                        ask(
                          q.prompt +
                            " • " +
                            q.options.join(" / ") +
                            " • Đáp án: " +
                            q.options[q.answer] +
                            " • " +
                            q.explanation,
                        )
                      }
                    >
                      <Sparkles /> Hỏi AI
                    </button>
                    <button
                      className="primary"
                      onClick={() => {
                        setIndex(index + 1);
                        select(undefined);
                      }}
                    >
                      {index + 1 === items.length ? "Kết quả" : "Tiếp theo"}
                    </button>
                  </div>
                </>
              )}
            </>
          ) : (
            <>
              <h2>
                Kết quả · {items.length - missed.length} / {items.length} câu
                đúng
              </h2>
              <div className="flex gap-2 flex-wrap">
                <button onClick={() => reset(round.questions)}>
                  Làm lại toàn bộ
                </button>
                {!!missed.length && (
                  <button className="primary" onClick={() => reset(missed)}>
                    Ôn {missed.length} câu sai
                  </button>
                )}
                <Dialog.Close>Đổi bài</Dialog.Close>
              </div>
            </>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
