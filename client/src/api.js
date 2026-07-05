const BASE = "/api";

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  generateQuiz: (topic, gradeBand) =>
    request("/quizzes/generate", {
      method: "POST",
      body: JSON.stringify({ topic, gradeBand }),
    }),
  publishQuiz: (quiz) =>
    request("/quizzes", { method: "POST", body: JSON.stringify(quiz) }),
  listQuizzes: () => request("/quizzes"),
  getQuiz: (id) => request(`/quizzes/${id}`),
  getQuizFull: (id) => request(`/quizzes/${id}/full`),
  getAttempts: (id) => request(`/quizzes/${id}/attempts`),
  submitAttempt: (id, studentName, answers) =>
    request(`/quizzes/${id}/attempts`, {
      method: "POST",
      body: JSON.stringify({ studentName, answers }),
    }),
};
