import { mkdirSync, readFileSync, writeFileSync, copyFileSync } from "node:fs";

const target = new URL(process.env.EXAM_URL || "https://exam-toeic-ai.onrender.com");
if (target.protocol !== "https:" && target.hostname !== "localhost") {
  throw new Error("EXAM_URL must use HTTPS");
}
mkdirSync("loading-site", { recursive: true });
for (const file of ["src/logo.svg", "src/loading.css", "public/startup.js"]) {
  copyFileSync(file, "loading-site/" + file.split("/").pop());
}
const html = readFileSync("index.html", "utf8")
  .replaceAll("./src/", "./")
  .replace('<script type="module" src="./main.tsx"></script>',
    '<script src="./wake.js"></script>');
const wake = readFileSync("wake.js", "utf8").replace(
  '"EXAM_ORIGIN"', JSON.stringify(target.origin),
);
writeFileSync("loading-site/index.html", html);
writeFileSync("loading-site/wake.js", wake);
