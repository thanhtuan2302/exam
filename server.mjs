import express from "express";
import { createChat } from "./chat.mjs";
const app = createChat();
app.get("/api/ready", (_req, res) => {
  res.set("Access-Control-Allow-Origin", "*");
  res.set("Cache-Control", "no-store");
  res.json({ examReady: true });
});
app.use(express.static("dist"));
app.listen(
  Number(process.env.PORT || 3000),
  process.env.RENDER ? "0.0.0.0" : "127.0.0.1",
);
