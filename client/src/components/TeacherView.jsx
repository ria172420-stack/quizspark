import { useEffect, useState } from "react";
import { api } from "../api.js";
import QuizPreview from "./QuizPreview.jsx";
import AttemptsList from "./AttemptsList.jsx";

const GRADE_BANDS = ["K-2", "3-5", "6-8", "9-12"];

export default function TeacherView() {
  const [topic, setTopic] = useState("");
  const [gradeBand, setGradeBand] = useState(GRADE_BANDS[1]);
  const [draft, setDraft] = useState(null); // generated but not yet published
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [publishedQuizzes, setPublishedQuizzes] = useState([]);
  const [selectedQuizId, setSelectedQuizId] = useState(null);

  useEffect(() => {
    refreshQuizzes();
  }, []);

  async function refreshQuizzes() {
    try {
      const quizzes = await api.listQuizzes();
      setPublishedQuizzes(quizzes.sort((a, b) => b.createdAt - a.createdAt));
    } catch (err) {
      console.error(err);
    }
  }

  async function handleGenerate(e) {
    e.preventDefault();
    setError("");
    setDraft(null);
    if (!topic.trim()) {
      setError("Enter a topic first.");
      return;
    }
    setLoading(true);
    try {
      const quiz = await api.generateQuiz(topic.trim(), gradeBand);
      setDraft(quiz);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handlePublish() {
    if (!draft) return;
    setLoading(true);
    try {
      await api.publishQuiz(draft);
      setDraft(null);
      setTopic("");
      await refreshQuizzes();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="teacher-view">
      <section className="card">
        <h2>Generate a quiz</h2>
        <form onSubmit={handleGenerate} className="generate-form">
          <label>
            Topic
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g. Photosynthesis"
            />
          </label>
          <label>
            Grade band
            <select value={gradeBand} onChange={(e) => setGradeBand(e.target.value)}>
              {GRADE_BANDS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </label>
          <button type="submit" disabled={loading}>
            {loading ? "Generating..." : "Generate quiz"}
          </button>
        </form>
        {error && <p className="error">{error}</p>}

        {draft && (
          <div className="draft">
            <h3>Preview</h3>
            <QuizPreview quiz={draft} />
            <div className="draft-actions">
              <button onClick={handlePublish} disabled={loading}>
                Publish
              </button>
              <button onClick={handleGenerate} disabled={loading} className="secondary">
                Regenerate
              </button>
            </div>
          </div>
        )}
      </section>

      <section className="card">
        <h2>Published quizzes</h2>
        {publishedQuizzes.length === 0 && <p>No quizzes published yet.</p>}
        <ul className="quiz-list">
          {publishedQuizzes.map((q) => (
            <li key={q.id}>
              <button
                className="link-button"
                onClick={() => setSelectedQuizId(q.id === selectedQuizId ? null : q.id)}
              >
                {q.topic} <span className="tag">{q.gradeBand}</span>
              </button>
              {selectedQuizId === q.id && <AttemptsList quizId={q.id} />}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
