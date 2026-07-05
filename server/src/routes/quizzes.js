import { Router } from "express";
import { nanoid } from "nanoid";
import { QuizStore, AttemptStore } from "../db.js";
import { generateQuiz, ValidationError, GenerationError, GRADE_BANDS } from "../quizGenerator.js";

const router = Router();

// POST /api/quizzes/generate  { topic, gradeBand }
// Generates a quiz via Claude but does NOT persist it - lets the teacher
// preview and regenerate before "publishing".
router.post("/generate", async (req, res) => {
  const { topic, gradeBand } = req.body;
  try {
    const quiz = await generateQuiz(topic, gradeBand);
    res.json({ ...quiz, gradeBands: GRADE_BANDS });
  } catch (err) {
    if (err instanceof ValidationError) {
      return res.status(400).json({ error: err.message });
    }
    if (err instanceof GenerationError) {
      // The model never produced valid output after retries - a real
      // failure mode worth surfacing distinctly from a plain 500.
      return res.status(502).json({ error: err.message });
    }
    console.error(err);
    res.status(500).json({ error: "Unexpected server error generating quiz" });
  }
});

// POST /api/quizzes  { topic, gradeBand, questions } -> publishes/persists it
router.post("/", (req, res) => {
  const { topic, gradeBand, questions } = req.body;
  if (!topic || !gradeBand || !Array.isArray(questions) || questions.length !== 5) {
    return res.status(400).json({ error: "topic, gradeBand, and 5 questions are required" });
  }
  const quiz = {
    id: nanoid(10),
    topic,
    gradeBand,
    questions,
    published: true,
    createdAt: Date.now(),
  };
  QuizStore.create(quiz);
  res.status(201).json(quiz);
});

// GET /api/quizzes -> published quizzes, for the student picker
router.get("/", (req, res) => {
  res.json(
    QuizStore.published().map(({ id, topic, gradeBand, createdAt }) => ({
      id,
      topic,
      gradeBand,
      createdAt,
    }))
  );
});

// GET /api/quizzes/:id -> full quiz (student needs question text + options,
// but NOT correctIndex/explanation up front - those come back after submit)
router.get("/:id", (req, res) => {
  const quiz = QuizStore.get(req.params.id);
  if (!quiz) return res.status(404).json({ error: "Quiz not found" });
  res.json({
    id: quiz.id,
    topic: quiz.topic,
    gradeBand: quiz.gradeBand,
    questions: quiz.questions.map(({ question, options }) => ({ question, options })),
  });
});

// GET /api/quizzes/:id/full -> teacher-only view including answer key
router.get("/:id/full", (req, res) => {
  const quiz = QuizStore.get(req.params.id);
  if (!quiz) return res.status(404).json({ error: "Quiz not found" });
  res.json(quiz);
});

// GET /api/quizzes/:id/attempts -> past attempts for teacher view
router.get("/:id/attempts", (req, res) => {
  const quiz = QuizStore.get(req.params.id);
  if (!quiz) return res.status(404).json({ error: "Quiz not found" });
  res.json(AttemptStore.forQuiz(req.params.id));
});

export default router;
