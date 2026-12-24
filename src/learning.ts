import { grammarChapters } from "./grammar-data";
import { create } from "zustand";
import { z } from "zod";
import { vocabularyDecks } from "./vocabulary";
import type { Question } from "./store";

export const catalog = Object.entries(vocabularyDecks).flatMap(([deck, list]) =>
  list.map((item, i) => ({
    id: deck + ":" + i,
    deck,
    word: item.word,
    meaning: item.meaning,
    example: item.example,
  })),
);
export const byId = new Map(catalog.map((item) => [item.id, item]));
const wordId = z.string().refine((id) => byId.has(id));
const date = z.iso.date();
const label = z.string().min(1).max(2000);
const number = z.int().nonnegative();
const question = z
  .object({
    prompt: label,
    options: z.array(label).min(2).max(6),
    answer: number,
    explanation: label,
    audio: label.optional(),
    wordId: wordId.optional(),
    mode: z.enum(["meaning", "listening", "cloze"]).optional(),
    wrong: number,
  })
  .refine(
    (q) =>
      q.answer < q.options.length &&
      q.wrong < q.options.length &&
      q.answer !== q.wrong,
  );
const learning = z.object({
  goal: z.int().min(1).max(500),
  stars: z.array(wordId),
  reviews: z.record(wordId, z.object({ date, step: z.int().min(-1).max(5) })),
  mistakes: z.array(question),
  days: z.record(date, number),
  marked: z.array(wordId),
  markDate: date,
  history: z
    .array(
      z
        .object({
          time: number.max(8640000000000000),
          title: label,
          score: number,
          total: number.positive(),
        })
        .refine((r) => r.score <= r.total),
    )
    .max(200),
});
export type Learning = z.infer<typeof learning>;
export function day(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
const key = "toeic.study.v1";
function empty(): Learning {
  return {
    goal: 10,
    stars: [],
    reviews: {},
    mistakes: [],
    days: {},
    marked: [],
    markDate: day(),
    history: [],
  };
}
function load() {
  try {
    const saved = localStorage.getItem(key);
    if (saved) return learning.parse(JSON.parse(saved));
    const data = empty();
    for (const [deck, list] of Object.entries(vocabularyDecks)) {
      const learned = new Set(
        JSON.parse(
          localStorage.getItem("vocaprep." + deck + ".learned") || "[]",
        ),
      );
      list.forEach((item, i) => {
        if (learned.has(item.word))
          data.reviews[deck + ":" + i] = { date: day(), step: -1 };
      });
    }
    return data;
  } catch {
    return empty();
  }
}
export const useLearning = create<{ data: Learning; unsaved: boolean }>(() => ({
  data: load(),
  unsaved: false,
}));
window.addEventListener("storage", (event) => {
  if (event.key === key || event.key === null)
    useLearning.setState({ data: load(), unsaved: false });
});
export function update(change: (d: Learning) => void) {
  const d = structuredClone(useLearning.getState().data);
  change(d);
  try {
    localStorage.setItem(key, JSON.stringify(d));
    useLearning.setState({ data: d, unsaved: false });
  } catch {
    useLearning.setState({ data: d, unsaved: true });
  }
}
function activity(d: Learning) {
  const today = day();
  d.days[today] = (d.days[today] ?? 0) + 1;
}
export function star(id: string) {
  update((d) => {
    d.stars = d.stars.includes(id)
      ? d.stars.filter((x) => x !== id)
      : [id, ...d.stars];
  });
}
export function mark(id: string, known: boolean) {
  update((d) => {
    if (!known) {
      delete d.reviews[id];
      return;
    }
    if (d.markDate !== day()) {
      d.markDate = day();
      d.marked = [];
    }
    if (!d.marked.includes(id)) {
      activity(d);
      d.marked.push(id);
    }
    d.reviews[id] = { step: 0, date: day(1) };
  });
}
function schedule(d: Learning, id: string, correct: boolean) {
  const prev = d.reviews[id];
  if (correct && prev && prev.date > day()) return;
  const step = correct ? Math.min(5, (prev?.step ?? -1) + 1) : -1;
  d.reviews[id] = {
    step,
    date: correct ? day([1, 3, 7, 14, 30, 60][step]) : day(),
  };
}
export function practice(id: string, correct: boolean) {
  update((d) => {
    activity(d);
    schedule(d, id, correct);
  });
}
export function recordAnswer(q: Question, choice: number) {
  update((d) => {
    activity(d);
    const correct = choice === q.answer;
    if (q.wordId) schedule(d, q.wordId, correct);
    d.mistakes = d.mistakes.filter((m) =>
      q.wordId
        ? m.wordId !== q.wordId || m.mode !== q.mode
        : m.prompt !== q.prompt,
    );
    if (!correct) d.mistakes.unshift({ ...q, wrong: choice });
  });
}
export function finish(title: string, score: number, total: number) {
  update((d) => {
    d.history.unshift({ title, score, total, time: Date.now() });
    d.history.length = Math.min(200, d.history.length);
  });
}

const prefKeys = [
  "toeic.language",
  "toeic.deck",
  "toeic.theme",
  "toeic.chapter",
  ...Object.keys(vocabularyDecks).flatMap((id) => [
    "vocaprep." + id + ".learned",
    "toeic.position." + id,
  ]),
];
const backup = z
  .object({
    version: z.literal(1),
    data: learning,
    prefs: z.record(z.string(), z.string()),
  })
  .strict();
export function exportData() {
  const prefs = Object.fromEntries(
    prefKeys
      .filter((k) => localStorage.getItem(k) !== null)
      .map((k) => [k, localStorage.getItem(k)]),
  );
  const blob = new Blob(
    [JSON.stringify({ version: 1, data: useLearning.getState().data, prefs })],
    { type: "application/json" },
  );
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "toeic-master-" + day() + ".json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
export async function importData(file: File, confirmText: string) {
  if (file.size > 5 * 1024 * 1024) throw Error();
  const { data, prefs } = backup.parse(JSON.parse(await file.text()));
  for (const [k, v] of Object.entries(prefs)) {
    if (!prefKeys.includes(k)) throw Error();
    if (k === "toeic.chapter" && !grammarChapters.some((c) => c.id === v))
      throw Error();
    if (k.endsWith(".learned")) {
      const words = new Set(
        catalog.filter((w) => w.deck === k.split(".")[1]).map((w) => w.word),
      );
      z.array(z.string().refine((w) => words.has(w))).parse(JSON.parse(v));
    } else if (k.startsWith("toeic.position.")) {
      if (!catalog.some((w) => w.deck === k.split(".")[2] && w.word === v))
        throw Error();
    } else if (k === "toeic.deck" && !Object.hasOwn(vocabularyDecks, v))
      throw Error();
    else if (k === "toeic.language" && !["vi", "en", "ja"].includes(v))
      throw Error();
    else if (k === "toeic.theme" && !["dark", "light"].includes(v))
      throw Error();
  }
  if (!window.confirm(confirmText)) return;
  const original = [...prefKeys, key].map(
    (k) => [k, localStorage.getItem(k)] as const,
  );
  try {
    for (const k of prefKeys)
      if (Object.hasOwn(prefs, k)) localStorage.setItem(k, prefs[k]);
      else localStorage.removeItem(k);
    localStorage.setItem(key, JSON.stringify(data));
  } catch (e) {
    for (const [k] of original) localStorage.removeItem(k);
    for (const [k, v] of original) if (v !== null) localStorage.setItem(k, v);
    throw e;
  }
  location.reload();
}
