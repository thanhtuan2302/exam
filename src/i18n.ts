import { grammarChapters } from "./grammar-data";
import { create } from "zustand";
export type Lang = "vi" | "en" | "ja";
const phrases = {
  "Tạo đề từ chưa thuộc": {
    en: "Quiz on unlearned words",
    ja: "未習得の単語で問題を作成",
  },
  "Đang tạo đề…": { en: "Creating quiz…", ja: "問題を作成中…" },
  "Bạn đã thuộc hết từ trong bộ này.": {
    en: "You’ve learned every word in this deck.",
    ja: "このセットの単語はすべて習得済みです。",
  },
  "Hủy tạo đề": { en: "Cancel generation", ja: "作成を中止" },
  "Chưa tạo được đề. Vui lòng thử lại.": {
    en: "Couldn’t create the quiz. Please try again.",
    ja: "問題を作成できませんでした。もう一度お試しください。",
  },
  "Phân tích lỗi sai": { en: "Analyze mistakes", ja: "間違いを分析" },
  "Đang phân tích…": { en: "Analyzing…", ja: "分析中…" },
  "Mẫu phân tích": { en: "Mistakes sampled", ja: "分析対象の誤答数" },
  "Ẩn phân tích": { en: "Hide analysis", ja: "分析を閉じる" },
  "Tập trung": { en: "Focus", ja: "集中モード" },
  "Thoát tập trung": { en: "Exit focus", ja: "集中モードを終了" },
  "Bỏ lọc": { en: "Clear filters", ja: "絞り込みを解除" },
  "Chuyển thẻ": { en: "Change card", ja: "カード切替" },
  "Hiện hoặc ẩn nghĩa": { en: "Toggle meaning", ja: "意味の表示切替" },
  "Chương trước": { en: "Previous chapter", ja: "前の章" },
  "Chương sau": { en: "Next chapter", ja: "次の章" },
  "Trong chương này": { en: "In this chapter", ja: "この章の内容" },
  "Đến bài học": { en: "Skip to lesson", ja: "学習内容へ" },
  "Dừng trả lời": { en: "Stop response", ja: "回答を停止" },
  "Luyện phỏng vấn bằng tiếng Anh": {
    en: "Practice a job interview",
    ja: "英語の面接を練習する",
  },
  "Đố mình một câu TOEIC": {
    en: "Give me a TOEIC question",
    ja: "TOEICの問題を出して",
  },
  "Xem lại đáp án": { en: "Review answers", ja: "解答を確認" },
  "Ngày học": { en: "Active days", ja: "学習日数" },
  "Xáo trộn": { en: "Shuffle", ja: "シャッフル" },
  "Gợi ý": { en: "Hint", ja: "ヒント" },
  "Ôn tập ngay": { en: "Review now", ja: "今すぐ復習" },
  "Chọn đáp án": { en: "Choose an answer", ja: "解答を選ぶ" },
  "Tổng quan": { en: "Overview", ja: "概要" },
  "Yêu thích": { en: "Favorites", ja: "お気に入り" },
  "Lưu từ": { en: "Save word", ja: "単語を保存" },
  "Bỏ yêu thích": { en: "Remove favorite", ja: "お気に入りから削除" },
  "Sổ tay câu sai": { en: "Mistakes", ja: "間違いノート" },
  "Ôn hôm nay": { en: "Due today", ja: "今日の復習" },
  "Ôn tập": { en: "Review", ja: "復習" },
  "Tiếp tục học": { en: "Continue studying", ja: "学習を続ける" },
  "Ngày liên tiếp": { en: "Day streak", ja: "連続学習日数" },
  "Mục tiêu hôm nay": { en: "Daily goal", ja: "今日の目標" },
  lượt: { en: "activities", ja: "回" },
  "Mỗi từ mới đánh dấu đã thuộc, mỗi lần trả lời hoặc ôn tập được tính một lượt.":
    {
      en: "Each new learned word, answer or review counts as one activity.",
      ja: "習得済みにした新しい単語、解答、復習をそれぞれ1回と数えます。",
    },
  "Hoạt động": { en: "Activity", ja: "学習記録" },
  "7 ngày": { en: "7 days", ja: "7日間" },
  "30 ngày": { en: "30 days", ja: "30日間" },
  "Lịch sử": { en: "History", ja: "履歴" },
  "Chưa hoàn thành bài nào.": {
    en: "No completed sessions yet.",
    ja: "完了した記録はありません。",
  },
  "Trò chơi": { en: "Games", ja: "ゲーム" },
  "Ghép nghĩa": { en: "Match pairs", ja: "意味合わせ" },
  "Xếp chữ": { en: "Unscramble", ja: "並べ替え" },
  "Chọn từ và nghĩa tương ứng.": {
    en: "Pair each word with its meaning.",
    ja: "単語と意味をペアにしましょう。",
  },
  "Sắp xếp các chữ cái để tìm từ đúng.": {
    en: "Rearrange the letters to find the word.",
    ja: "文字を並べ替えて単語を作りましょう。",
  },
  "Nhập từ": { en: "Type the word", ja: "単語を入力" },
  "Kiểm tra": { en: "Check", ja: "確認" },
  "Chơi lại": { en: "Play again", ja: "もう一度" },
  "Sao lưu": { en: "Backup", ja: "バックアップ" },
  "Xuất JSON": { en: "Export JSON", ja: "JSONを書き出す" },
  "Nhập JSON": { en: "Import JSON", ja: "JSONを読み込む" },
  "Chỉ lưu trên trình duyệt này. Hãy xuất tệp trước khi đổi thiết bị.": {
    en: "Saved in this browser only. Export before switching devices.",
    ja: "このブラウザにのみ保存されます。端末の変更前に書き出してください。",
  },
  "Thay thế tiến độ và cài đặt hiện tại bằng dữ liệu trong tệp?": {
    en: "Replace current progress and settings with this backup?",
    ja: "現在の進捗と設定をバックアップで置き換えますか？",
  },
  "Không thể đọc hoặc lưu dữ liệu. Kiểm tra tệp và dung lượng trình duyệt.": {
    en: "Unable to read or save data. Check the file and browser storage.",
    ja: "データを読み書きできません。ファイルと空き容量を確認してください。",
  },
  "Nhấn biểu tượng tim trên thẻ để lưu từ.": {
    en: "Use the heart on a flashcard to save a word.",
    ja: "カードのハートを押すと単語を保存できます。",
  },
  "Bạn chưa có câu sai cần ôn.": {
    en: "No mistakes to review.",
    ja: "復習する間違いはありません。",
  },
  "Chưa có từ đến hạn.": {
    en: "No words due right now.",
    ja: "今復習する単語はありません。",
  },
  "Lần ôn tới": { en: "Next review", ja: "次の復習" },
  "Xem đáp án": { en: "Show answer", ja: "答えを見る" },
  "Chưa nhớ": { en: "Again", ja: "もう一度" },
  "Đã nhớ": { en: "Remembered", ja: "覚えた" },
  "Đã chọn": { en: "Your choice", ja: "選んだ答え" },
  "Ôn từ yêu thích": { en: "Review favorites", ja: "お気に入りを復習" },
  "Nhớ đúng sẽ ôn lại sau 1, 3, 7, 14, 30 rồi 60 ngày. Từ chưa nhớ được giữ lại hôm nay.":
    {
      en: "Correct recalls are spaced by 1, 3, 7, 14, 30 then 60 days. Missed words stay due today.",
      ja: "正解すると1、3、7、14、30、60日後に復習します。間違えた単語は今日の復習に残ります。",
    },
  "Đã đạt mục tiêu": { en: "Goal reached", ja: "目標達成" },
  "Chưa khớp": { en: "Try another pair", ja: "もう一度選んでください" },
  "Bắt đầu": { en: "Start", ja: "開始" },
  "Chính xác": { en: "Accuracy", ja: "正答率" },
  "Hoàn thành": { en: "Completed", ja: "完了" },
  "Chưa đúng": { en: "Incorrect", ja: "不正解" },
  "Tiến độ kiểm tra": { en: "Quiz progress", ja: "テストの進捗" },
  Bộ: { en: "Set", ja: "セット" },

  "Từ vựng": { en: "Vocabulary", ja: "単語" },
  "Ngữ pháp": { en: "Grammar", ja: "文法" },
  "Ngôn ngữ": { en: "Language", ja: "言語" },
  "Đổi giao diện": { en: "Toggle theme", ja: "テーマ切替" },
  "Từ vựng TOEIC": { en: "TOEIC vocabulary", ja: "TOEIC単語" },
  "Bộ từ vựng": { en: "Vocabulary set", ja: "単語セット" },
  "Đã thuộc": { en: "Learned", ja: "習得済み" },
  "Chưa thuộc": { en: "Not learned", ja: "未習得" },
  "Tất cả": { en: "All", ja: "すべて" },
  "Tiến độ học": { en: "Study progress", ja: "学習の進捗" },
  Thẻ: { en: "Card", ja: "カード" },
  "Nghe phát âm": { en: "Listen to pronunciation", ja: "発音を聞く" },
  "Ẩn nghĩa và ví dụ": {
    en: "Hide meaning and example",
    ja: "意味と例文を隠す",
  },
  "Xem nghĩa và ví dụ": {
    en: "Show meaning and example",
    ja: "意味と例文を見る",
  },
  "Nghe ví dụ": { en: "Play example", ja: "例文を聞く" },
  "Ẩn bản dịch": { en: "Hide translation", ja: "訳を隠す" },
  "Hiện bản dịch": { en: "Show translation", ja: "訳を見る" },
  "Từ trước": { en: "Previous", ja: "前へ" },
  "Từ sau": { en: "Next", ja: "次へ" },
  "Kiểm tra từ vựng": { en: "Vocabulary quiz", ja: "単語テスト" },
  "Tìm từ": { en: "Find word", ja: "単語検索" },
  "Chọn nghĩa": { en: "Choose meaning", ja: "意味を選ぶ" },
  "Điền từ": { en: "Fill in the blank", ja: "穴埋め" },
  "Nghe và chọn từ": { en: "Listen and choose", ja: "聞いて選ぶ" },
  "Danh sách từ": { en: "Word list", ja: "単語一覧" },
  "Tìm từ hoặc nghĩa": {
    en: "Search words or meanings",
    ja: "単語や意味で検索",
  },
  "Tìm từ hoặc nghĩa…": {
    en: "Search words or meanings…",
    ja: "単語や意味で検索…",
  },
  "Không có từ phù hợp.": {
    en: "No matching words.",
    ja: "該当する単語がありません。",
  },
  "Xem tất cả từ": { en: "Show all words", ja: "すべて表示" },
  "Ngữ pháp TOEIC": { en: "TOEIC grammar", ja: "TOEIC文法" },
  "Bài tập PDF": { en: "PDF exercises", ja: "PDF問題" },
  "Kiểm tra tổng hợp": { en: "Mixed quiz", ja: "総合テスト" },
  "Chủ điểm": { en: "Topics", ja: "学習項目" },
  "Kiểm tra chương": { en: "Chapter quiz", ja: "章末テスト" },
  "Trợ lý": { en: "Assistant", ja: "アシスタント" },
  Đóng: { en: "Close", ja: "閉じる" },
  Câu: { en: "Question", ja: "問題" },
  Đúng: { en: "Correct", ja: "正解数" },
  "Nghe lại": { en: "Replay", ja: "もう一度聞く" },
  "Chính xác!": { en: "Correct!", ja: "正解です！" },
  "Đáp án đúng là": { en: "Correct answer:", ja: "正解：" },
  "Đáp án": { en: "Answer", ja: "答え" },
  "Kết quả": { en: "Results", ja: "結果" },
  "Tiếp theo": { en: "Next", ja: "次へ" },
  "Làm lại toàn bộ": { en: "Try again", ja: "もう一度" },
  "Ôn câu sai": { en: "Review mistakes", ja: "間違えた問題を復習" },
  "Đổi bài": { en: "Change quiz", ja: "テストを変更" },
  "Xóa trò chuyện": { en: "Clear chat", ja: "会話を削除" },
  "Đóng trợ lý": { en: "Close assistant", ja: "チャットを閉じる" },
  "Bạn muốn luyện gì hôm nay?": {
    en: "What would you like to practice today?",
    ja: "今日は何を練習しますか？",
  },
  "Tin nhắn và bài học liên quan sẽ được gửi đến dịch vụ AI.": {
    en: "Your messages and relevant lesson content are sent to the AI service.",
    ja: "メッセージと関連する学習内容はAIサービスに送信されます。",
  },
  "Đang trả lời…": { en: "Assistant is typing…", ja: "回答中…" },
  "Giải thích chi tiết": { en: "Explain in detail", ja: "詳しく説明して" },
  "Cho thêm ví dụ": { en: "Give more examples", ja: "例をもっと見せて" },
  "Hỏi về tiếng Anh…": { en: "Ask about English…", ja: "英語について質問…" },
  Gửi: { en: "Send", ja: "送信" },
  "Bài học": { en: "Lesson", ja: "レッスン" },
  "Trợ lý đã đạt giới hạn lượt hỏi. Hãy thử lại sau.": {
    en: "Message limit reached. Try again later.",
    ja: "利用上限に達しました。後でもう一度お試しください。",
  },
  "Máy chủ chưa cấu hình trợ lý.": {
    en: "The assistant is not set up on the server.",
    ja: "アシスタントの設定が完了していません。",
  },
  "Chưa nhận được phản hồi từ máy chủ. Vui lòng thử lại.": {
    en: "No server response. Please try again.",
    ja: "応答がありません。もう一度お試しください。",
  },
  "Không phát được âm thanh. Hãy thử lại.": {
    en: "Audio playback failed. Please try again.",
    ja: "音声を再生できません。もう一度お試しください。",
  },
  "Tiến độ chỉ được lưu tạm trong trang này.": {
    en: "Progress is saved only while this page is open.",
    ja: "進捗はこのページを開いている間のみ保存されます。",
  },
  "Bộ này chưa đủ dữ liệu để kiểm tra.": {
    en: "Not enough words for this quiz.",
    ja: "テスト用の単語が足りません。",
  },
  "Từ nào vừa được đọc?": {
    en: "Which word did you hear?",
    ja: "聞こえた単語はどれですか？",
  },
  "Luyện thi TOEIC": { en: "TOEIC practice", ja: "TOEIC対策" },
} as const;
export type Phrase = keyof typeof phrases;
function initial(): Lang {
  try {
    const saved = localStorage.getItem("toeic.language");
    if (saved === "en" || saved === "ja") return saved;
  } catch {}
  return "vi";
}
export const useLanguage = create<{ lang: Lang; choose: (lang: Lang) => void }>(
  (set) => ({
    lang: initial(),
    choose(lang) {
      set({ lang });
      try {
        localStorage.setItem("toeic.language", lang);
      } catch {}
    },
  }),
);
export function translate(
  key: Phrase,
  lang = useLanguage.getState().lang,
): string {
  return lang === "vi" ? key : phrases[key][lang];
}
export function useText() {
  const { lang, choose } = useLanguage();
  return { lang, choose, tr: (key: Phrase) => translate(key, lang) };
}

const types: Record<string, Record<Lang, string>> = {
  noun: { vi: "Danh từ", en: "Noun", ja: "名詞" },
  verb: { vi: "Động từ", en: "Verb", ja: "動詞" },
  adj: { vi: "Tính từ", en: "Adjective", ja: "形容詞" },
  adv: { vi: "Trạng từ", en: "Adverb", ja: "副詞" },
  prep: { vi: "Giới từ", en: "Preposition", ja: "前置詞" },
  conj: { vi: "Liên từ", en: "Conjunction", ja: "接続詞" },
  phrase: { vi: "Cụm từ", en: "Phrase", ja: "語句" },
  "phrasal verb": { vi: "Cụm động từ", en: "Phrasal verb", ja: "句動詞" },
  "prep phrase": {
    vi: "Cụm giới từ",
    en: "Prepositional phrase",
    ja: "前置詞句",
  },
  "noun phrase": { vi: "Cụm danh từ", en: "Noun phrase", ja: "名詞句" },
  "verb phrase": { vi: "Cụm động từ", en: "Verb phrase", ja: "動詞句" },
  "adj phrase": { vi: "Cụm tính từ", en: "Adjective phrase", ja: "形容詞句" },
  "adv phrase": { vi: "Cụm trạng từ", en: "Adverb phrase", ja: "副詞句" },
};
export function wordType(type: string, lang: Lang) {
  const id = type === "adjective" ? "adj" : type === "adverb" ? "adv" : type;
  return types[id]?.[lang] ?? type;
}

const topics: Record<string, { en: string; ja: string }> = {
  "word-forms": { en: "Parts of speech and word order", ja: "品詞と語順" },
  tenses: { en: "Key verb tenses", ja: "基本の時制" },
  "agreement-passive": {
    en: "Subject–verb agreement and passive voice",
    ja: "主語と動詞の一致・受動態",
  },
  "verb-patterns": {
    en: "-ing forms and infinitives",
    ja: "動名詞・不定詞・動詞の原形",
  },
  "relative-clauses": {
    en: "Relative clauses and reduced forms",
    ja: "関係詞節とその省略",
  },
  connectors: { en: "Conjunctions and prepositions", ja: "接続詞と前置詞" },
  "conditionals-comparisons": {
    en: "Conditionals and comparisons",
    ja: "条件文と比較",
  },
};
export function topicLabel(chapter: { id: string; title: string }, lang: Lang) {
  return lang === "vi"
    ? chapter.title
    : (topics[chapter.id]?.[lang] ?? chapter.title);
}

const ruleHeadings: Record<string, { en: string; ja: string }> = {
  "Danh từ": { en: "Nouns", ja: "名詞" },
  "Tính từ": { en: "Adjectives", ja: "形容詞" },
  "Tính từ đuôi -ing và -ed": {
    en: "Adjectives ending in -ing and -ed",
    ja: "-ing と -ed で終わる形容詞",
  },
  "Trạng từ": { en: "Adverbs", ja: "副詞" },
  "Hiện tại đơn": { en: "Present simple", ja: "現在形" },
  "Hiện tại tiếp diễn": { en: "Present continuous", ja: "現在進行形" },
  "Quá khứ đơn": { en: "Past simple", ja: "過去形" },
  "Tương lai đơn": { en: "Simple future", ja: "未来形" },
  "Hiện tại hoàn thành": { en: "Present perfect", ja: "現在完了形" },
  "Quá khứ hoàn thành": { en: "Past perfect", ja: "過去完了形" },
  "Mệnh đề thời gian và điều kiện": {
    en: "Time and condition clauses",
    ja: "時と条件を表す節",
  },
  "Tìm chủ ngữ chính": {
    en: "Identifying the main subject",
    ja: "主語の見つけ方",
  },
  "Từ chỉ lượng và đại từ bất định": {
    en: "Quantifiers and indefinite pronouns",
    ja: "数量詞と不定代名詞",
  },
  "Hai chủ ngữ nối với nhau": { en: "Compound subjects", ja: "複合主語" },
  "Cấu trúc bị động": { en: "Passive constructions", ja: "受動態の構文" },
  "Động từ đi với to V": {
    en: "Verbs followed by a to-infinitive",
    ja: "to不定詞を取る動詞",
  },
  "Động từ đi với V-ing": {
    en: "Verbs followed by a gerund",
    ja: "動名詞を取る動詞",
  },
  "Có tân ngữ trước to V": {
    en: "Objects before a to-infinitive",
    ja: "目的語を伴うto不定詞",
  },
  "To là giới từ": { en: "To as a preposition", ja: "前置詞の to" },
  "Sai khiến": { en: "Causative verbs", ja: "使役動詞" },
  "Who, whom, which và that": {
    en: "Who, whom, which and that",
    ja: "who・whom・which・that",
  },
  "Whose, where và when": {
    en: "Whose, where and when",
    ja: "whose・where・when",
  },
  "Rút gọn chủ động": {
    en: "Reduced active clauses",
    ja: "能動態の関係詞節の短縮",
  },
  "Rút gọn bị động": {
    en: "Reduced passive clauses",
    ja: "受動態の関係詞節の短縮",
  },
  "Nguyên nhân và nhượng bộ": { en: "Cause and concession", ja: "原因と譲歩" },
  "Thời gian, hạn chót và điều kiện": {
    en: "Time, deadlines and conditions",
    ja: "時・期限・条件",
  },
  "Mục đích, tương phản và ngoại trừ": {
    en: "Purpose, contrast and exceptions",
    ja: "目的・対比・例外",
  },
  "Các cặp cố định": { en: "Fixed pairs", ja: "対になる表現" },
  "Điều kiện loại 1": { en: "First conditional", ja: "第1条件文" },
  "Điều kiện loại 2": { en: "Second conditional", ja: "第2条件文" },
  "Điều kiện loại 3": { en: "Third conditional", ja: "第3条件文" },
  "So sánh bằng, hơn và nhất": {
    en: "Equality, comparatives and superlatives",
    ja: "同等比較・比較級・最上級",
  },
};
export function ruleHeading(title: string, lang: Lang) {
  return lang === "vi" ? title : (ruleHeadings[title]?.[lang] ?? title);
}

export function quizPrompt(mode: string, prompt: string, lang: Lang) {
  if (mode === "listening") return translate("Từ nào vừa được đọc?", lang);
  if (mode !== "meaning") return prompt;
  return lang === "vi"
    ? prompt + " có nghĩa là gì?"
    : lang === "ja"
      ? "「" + prompt + "」の意味は？"
      : "What does “" + prompt + "” mean?";
}
export function historyTitle(title: string, lang: Lang) {
  for (const key of Object.keys(phrases) as Phrase[]) {
    if (
      [key, phrases[key].en, phrases[key].ja].some((value) => value === title)
    )
      return translate(key, lang);
  }
  for (const chapter of grammarChapters) {
    if (
      (["vi", "en", "ja"] as const).some(
        (l) => topicLabel(chapter, l) === title,
      )
    )
      return topicLabel(chapter, lang);
  }
  return title;
}
