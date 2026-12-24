import type { Phrase } from "./i18n";
import { create } from "zustand";
export const useTutor = create<{
  topic: string;
  open: boolean;
  ask: (topic: string) => void;
  close: () => void;
}>((set) => ({
  topic: "",
  open: false,
  ask: (topic) => set({ topic, open: true }),
  close: () => set({ open: false }),
}));
export type Question = {
  prompt: string;
  options: string[];
  answer: number;
  explanation: string;
  audio?: string;
  wordId?: string;
  mode?: "meaning" | "listening" | "cloze";
};
export type Round = { title: string; questions: Question[] };
let player: HTMLAudioElement | undefined;
export function stop() {
  player?.pause();
  player = undefined;
}
export function play(
  word: string,
  onError: (msg: Phrase | "") => void,
  deck?: string,
) {
  stop();
  onError("");
  const name = word
    .normalize("NFC")
    .toLowerCase()
    .replace(/[^a-z0-9-]/gu, (c) => "_" + c.codePointAt(0)!.toString(16) + "_");
  const audio = new Audio(
    "./assets/audio/" + (deck ? "examples/" + deck + "/" : "") + name + ".wav",
  );
  player = audio;
  audio.play().catch(() => {
    if (player === audio) onError("Không phát được âm thanh. Hãy thử lại.");
  });
}
