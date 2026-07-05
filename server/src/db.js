// Deliberately simple JSON-file store instead of SQLite.
//
// Decision (mine, made before handing anything to Claude Code): for a 48-hour
// take-home with no concurrent-write requirements, a file-backed JSON store
// removes an entire class of "does better-sqlite3 compile on the grader's
// machine" failures for a negligible durability tradeoff. If this were a real
// product feature I'd reach for SQLite (or Postgres) instead - see README.

import { readFileSync, writeFileSync, existsSync, mkdirSync } from "fs";
import { fileURLToPath } from "url";
import path from "path";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, "..", "data");
const QUIZZES_FILE = path.join(DATA_DIR, "quizzes.json");
const ATTEMPTS_FILE = path.join(DATA_DIR, "attempts.json");

function ensureFile(file) {
  if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true });
  if (!existsSync(file)) writeFileSync(file, "[]", "utf-8");
}

function readJson(file) {
  ensureFile(file);
  try {
    return JSON.parse(readFileSync(file, "utf-8"));
  } catch {
    // Corrupt/empty file - fail safe rather than crashing the server.
    return [];
  }
}

function writeJson(file, data) {
  ensureFile(file);
  writeFileSync(file, JSON.stringify(data, null, 2), "utf-8");
}

export const QuizStore = {
  all() {
    return readJson(QUIZZES_FILE);
  },
  published() {
    return this.all().filter((q) => q.published);
  },
  get(id) {
    return this.all().find((q) => q.id === id) || null;
  },
  create(quiz) {
    const quizzes = this.all();
    quizzes.push(quiz);
    writeJson(QUIZZES_FILE, quizzes);
    return quiz;
  },
  update(id, patch) {
    const quizzes = this.all();
    const idx = quizzes.findIndex((q) => q.id === id);
    if (idx === -1) return null;
    quizzes[idx] = { ...quizzes[idx], ...patch };
    writeJson(QUIZZES_FILE, quizzes);
    return quizzes[idx];
  },
};

export const AttemptStore = {
  all() {
    return readJson(ATTEMPTS_FILE);
  },
  forQuiz(quizId) {
    return this.all()
      .filter((a) => a.quizId === quizId)
      .sort((a, b) => b.createdAt - a.createdAt);
  },
  create(attempt) {
    const attempts = this.all();
    attempts.push(attempt);
    writeJson(ATTEMPTS_FILE, attempts);
    return attempt;
  },
};
