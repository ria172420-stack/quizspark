import "dotenv/config";
import express from "express";
import cors from "cors";
import quizzesRouter from "./routes/quizzes.js";
import attemptsRouter from "./routes/attempts.js";

const app = express();
app.use(cors());
app.use(express.json());

app.use("/api/quizzes", quizzesRouter);
// Attempt routes are nested under /api/quizzes/:id/attempts
app.use("/api/quizzes", attemptsRouter);

app.get("/api/health", (req, res) => res.json({ ok: true }));

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`QuizSpark server listening on http://localhost:${PORT}`);
  if (!process.env.GEMINI_API_KEY && process.env.MOCK_MODE !== "true") {
    console.warn("WARNING: GEMINI_API_KEY is not set - quiz generation will fail. Copy .env.example to .env and add your key, or set MOCK_MODE=true.");
  }
});
