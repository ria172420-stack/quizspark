import { Router } from "express";
import { nanoid } from "nanoid";
import { QuizStore, AttemptStore } from "../db.js";

const router = Router();

// POST /api/quizzes/:id/attempts  { studentName, answers: [0,2,1,3,0] }
router.post("/:id/attempts", (req, res) => {
  const quiz = QuizStore.get(req.params.id);
  if (!quiz) return res.status(404).json({ error: "Quiz not found" });

  const { studentName, answers } = req.body;
  if (!studentName || !studentName.trim()) {
    return res.status(400).json({ error: "studentName is required" });
  }
  if (!Array.isArray(answers) || answers.length !== quiz.questions.length) {
    return res.status(400).json({ error: `Expected ${quiz.questions.length} answers` });
  }

  const results = quiz.questions.map((q, i) => {
    const selected = answers[i];
    const correct = selected === q.correctIndex;
    return {
      question: q.question,
      options: q.options,
      selected,
      correctIndex: q.correctIndex,
      correct,
      explanation: q.explanation,
    };
  });
  const score = results.filter((r) => r.correct).length;

  const attempt = {
    id: nanoid(10),
    quizId: quiz.id,
    studentName: studentName.trim(),
    score,
    total: quiz.questions.length,
    createdAt: Date.now(),
  };
  AttemptStore.create(attempt);

  res.status(201).json({ ...attempt, results });
});

export default router;
