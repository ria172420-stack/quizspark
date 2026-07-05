import { callGemini } from "./geminiClient.js";
import { mockGenerateQuiz } from "./mockQuiz.js";

const GRADE_BANDS = ["K-2", "3-5", "6-8", "9-12"];
const MOCK_MODE = process.env.MOCK_MODE === "true";

// --- Prompt ---------------------------------------------------------------
//
// v1 of this prompt just said "return JSON for 5 MCQ questions about {topic}".
// Problems that showed up immediately: the model wrapped output in ```json
// fences about half the time, occasionally returned 4 or 6 questions instead
// of 5, and for K-2 topics sometimes wrote answer options an actual 6-year-old
// couldn't read. The version below is what fixed each of those - see
// CLAUDE_LOG.md / the prompt-iteration note for the "what I changed and why".
function buildPrompt(topic, gradeBand) {
  return `You are writing a 5-question multiple-choice quiz for a K-12 classroom tool.

Topic: "${topic}"
Grade band: ${gradeBand}

Requirements:
- Exactly 5 questions.
- Each question has exactly 4 answer options, and exactly one is correct.
- Language, vocabulary, and question difficulty must match the ${gradeBand} grade band. (K-2 = simple sentences, everyday words; 9-12 = can use precise technical vocabulary.)
- Each question includes a one-sentence explanation of why the correct answer is correct.
- Do not repeat the same correct-option letter for every question - vary which option (0-3) is correct.

Respond with ONLY raw JSON, no markdown code fences, no commentary before or after. Use exactly this shape:

{
  "questions": [
    {
      "question": "string",
      "options": ["string", "string", "string", "string"],
      "correctIndex": 0,
      "explanation": "string"
    }
  ]
}`;
}

function buildRepairPrompt(rawOutput, errorMessage) {
  return `The following text was supposed to be raw JSON matching a quiz schema, but it failed validation with this error: "${errorMessage}".

Return ONLY corrected raw JSON (no markdown fences, no commentary) that fixes the problem while preserving the original quiz content as closely as possible.

Original output:
${rawOutput}`;
}

// --- Validation -------------------------------------------------------------

function extractJson(text) {
  // Strip ```json ... ``` or ``` ... ``` fences if the model added them anyway.
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1] : text;
  return candidate.trim();
}

function validateQuiz(parsed) {
  if (!parsed || typeof parsed !== "object") {
    throw new Error("Top-level value is not an object");
  }
  if (!Array.isArray(parsed.questions)) {
    throw new Error('"questions" is missing or not an array');
  }
  if (parsed.questions.length !== 5) {
    throw new Error(`Expected exactly 5 questions, got ${parsed.questions.length}`);
  }
  parsed.questions.forEach((q, i) => {
    if (typeof q.question !== "string" || !q.question.trim()) {
      throw new Error(`Question ${i} is missing "question" text`);
    }
    if (!Array.isArray(q.options) || q.options.length !== 4) {
      throw new Error(`Question ${i} does not have exactly 4 options`);
    }
    if (q.options.some((o) => typeof o !== "string" || !o.trim())) {
      throw new Error(`Question ${i} has an empty or non-string option`);
    }
    if (
      !Number.isInteger(q.correctIndex) ||
      q.correctIndex < 0 ||
      q.correctIndex > 3
    ) {
      throw new Error(`Question ${i} has an invalid correctIndex`);
    }
    if (typeof q.explanation !== "string" || !q.explanation.trim()) {
      throw new Error(`Question ${i} is missing an explanation`);
    }
  });
  return parsed;
}

function tryParseAndValidate(rawText) {
  const jsonStr = extractJson(rawText);
  const parsed = JSON.parse(jsonStr); // throws on malformed JSON
  return validateQuiz(parsed); // throws on schema violations
}

// --- Public entrypoint -------------------------------------------------------
//
// Strategy: try to parse+validate. If that fails, make ONE repair call that
// shows the model its own broken output plus the exact validation error and
// asks it to fix it (cheaper and usually more reliable than starting over).
// If the repair also fails, fall back to a full regeneration. Bounded at 3
// total model calls so a persistently broken response can't loop forever.
export async function generateQuiz(topic, gradeBand) {
  if (!topic || !topic.trim()) {
    throw new ValidationError("Topic is required");
  }
  if (!GRADE_BANDS.includes(gradeBand)) {
    throw new ValidationError(`gradeBand must be one of ${GRADE_BANDS.join(", ")}`);
  }

  if (MOCK_MODE) {
    return mockGenerateQuiz(topic.trim(), gradeBand);
  }

  const attempts = [];
  let lastRaw = "";
  let lastError = "";

  // Attempt 1: fresh generation
  lastRaw = await callGemini(buildPrompt(topic, gradeBand));
  try {
    return finalize(tryParseAndValidate(lastRaw), topic, gradeBand);
  } catch (err) {
    lastError = err.message;
    attempts.push({ stage: "generate", error: lastError });
  }

  // Attempt 2: targeted repair of the same broken output
  lastRaw = await callGemini(buildRepairPrompt(lastRaw, lastError));
  try {
    return finalize(tryParseAndValidate(lastRaw), topic, gradeBand);
  } catch (err) {
    lastError = err.message;
    attempts.push({ stage: "repair", error: lastError });
  }

  // Attempt 3: full regeneration from scratch, one more time
  lastRaw = await callGemini(buildPrompt(topic, gradeBand));
  try {
    return finalize(tryParseAndValidate(lastRaw), topic, gradeBand);
  } catch (err) {
    attempts.push({ stage: "regenerate", error: err.message });
    const combined = attempts.map((a) => `${a.stage}: ${a.error}`).join(" | ");
    throw new GenerationError(
      `Could not produce a valid quiz after ${attempts.length} attempts (${combined})`
    );
  }
}

function finalize(quiz, topic, gradeBand) {
  return { topic, gradeBand, questions: quiz.questions };
}

export class ValidationError extends Error {}
export class GenerationError extends Error {}
export { GRADE_BANDS };
