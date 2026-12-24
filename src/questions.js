function shuffled(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const other = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[other]] = [copy[other], copy[i]];
  }
  return copy;
}

const extraClozeForms = {
  "be supposed to": ["are supposed to"],
  "catch up": ["caught up"],
  refer: ["referred"],
  ship: ["shipped"],
};

function clozeForms(entry) {
  const word = entry.word;
  const forms = [word, ...(extraClozeForms[word] ?? [])];
  if (word.includes(" ")) return forms;
  const type = quizType(entry.type);
  const endsInConsonantY = /[^aeiou]y$/.test(word);
  if (type === "noun" || type === "verb") {
    if (endsInConsonantY) forms.push(word.slice(0, -1) + "ies");
    else forms.push(word + (/(?:[sxz]|[cs]h)$/.test(word) ? "es" : "s"));
  }
  if (type === "verb") {
    forms.push(endsInConsonantY ? word.slice(0, -1) + "ied" : word + (word.endsWith("e") ? "d" : "ed"));
    forms.push(word.replace(/([^e])e$/, "$1") + "ing");
  }
  return forms;
}

function blankExample(entry) {
  const forms = clozeForms(entry).map((word) => word
    .replace(/[.*+?^$(){}|[\]\\]/g, "\\$&")
    .replaceAll(" ", "(?:\\s+|\\s*-\\s*)"));
  const pattern = "(?<![\\p{L}\\p{N}])(?:" + forms.join("|") + ")(?![\\p{L}\\p{N}])";
  const match = new RegExp(pattern, "giu");
  const found = entry.example.match(match)?.[0]?.toLowerCase();
  if (!found) return null;
  return {
    prompt: entry.example.replace(match, (text) => text.toLowerCase() === found ? "____" : text),
    answer: found.replace(/\s*-\s*/g, "-"),
  };
}

function quizType(type) {
  return ({ adjective: "adj", adverb: "adv", "adj phrase": "adj", "verb phrase": "verb", "phrasal verb": "verb" })[type] ?? type;
}

function makeQuestion(entry, deck, mode) {
  const field = mode === "meaning" ? "meaning" : "word";
  const cloze = mode === "cloze" ? blankExample(entry) : null;
  const answer = cloze?.answer ?? entry[field];
  const sameType = quizType(entry.type);
  const candidates = shuffled(deck);
  const options = new Map([[answer.normalize("NFC").toLowerCase(), answer]]);
  // Prefer similar word types while keeping answer labels unique.
  for (const candidate of [...candidates.filter((item) => quizType(item.type) === sameType), ...candidates]) {
    if (candidate === entry) continue;
    if (mode === "cloze" && candidate.meaning.toLowerCase() === entry.meaning.toLowerCase()) continue;
    const text = candidate[field];
    const key = text.normalize("NFC").toLowerCase();
    if (!options.has(key)) options.set(key, text);
    if (options.size === 4) break;
  }
  return {
    prompt: mode === "listening" ? "Từ nào vừa được đọc?" : mode === "meaning" ? entry.word : cloze?.prompt,
    answer,
    entry,
    options: shuffled(options.values()),
  };
}

export { shuffled, makeQuestion };
