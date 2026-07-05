import { useEffect, useState } from "react";
import { api } from "../api.js";

export default function QuizTaker({ quizId, onExit }) {
  const [quiz, setQuiz] = useState(null);
  const [studentName, setStudentName] = useState("");
  const [started, setStarted] = useState(false);
  const [answers, setAnswers] = useState([]);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api
      .getQuiz(quizId)
      .then((q) => {
        setQuiz(q);
        setAnswers(new Array(q.questions.length).fill(null));
      })
      .catch((err) => setError(err.message));
  }, [quizId]);

  function selectAnswer(qIndex, optIndex) {
    setAnswers((prev) => {
      const next = [...prev];
      next[qIndex] = optIndex;
      return next;
    });
  }

  async function handleSubmit() {
    if (answers.some((a) => a === null)) {
      setError("Answer every question before submitting.");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const res = await api.submitAttempt(quizId, studentName.trim(), answers);
      setResult(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (error && !quiz) return <p className="error">{error}</p>;
  if (!quiz) return <p>Loading quiz...</p>;

  if (!started) {
    return (
      <div className="card">
        <h2>{quiz.topic}</h2>
        <p className="tag">{quiz.gradeBand}</p>
        <label>
          Your name
          <input
            type="text"
            value={studentName}
            onChange={(e) => setStudentName(e.target.value)}
            placeholder="e.g. Priya"
          />
        </label>
        <div className="draft-actions">
          <button disabled={!studentName.trim()} onClick={() => setStarted(true)}>
            Start quiz
          </button>
          <button className="secondary" onClick={onExit}>
            Back
          </button>
        </div>
      </div>
    );
  }

  if (result) {
    return (
      <div className="card">
        <h2>
          {result.score} / {result.total}
        </h2>
        <ol>
          {result.results.map((r, i) => (
            <li key={i}>
              <p className="question-text">{r.question}</p>
              <ul className="options">
                {r.options.map((opt, j) => (
                  <li
                    key={j}
                    className={
                      j === r.correctIndex
                        ? "correct"
                        : j === r.selected
                        ? "incorrect-selected"
                        : ""
                    }
                  >
                    {opt}
                    {j === r.correctIndex && <span className="badge">correct answer</span>}
                    {j === r.selected && j !== r.correctIndex && (
                      <span className="badge badge-muted">your answer</span>
                    )}
                  </li>
                ))}
              </ul>
              <p className="explanation">{r.explanation}</p>
            </li>
          ))}
        </ol>
        <button onClick={onExit}>Done</button>
      </div>
    );
  }

  return (
    <div className="card">
      <h2>{quiz.topic}</h2>
      <ol>
        {quiz.questions.map((q, i) => (
          <li key={i}>
            <p className="question-text">{q.question}</p>
            <ul className="options">
              {q.options.map((opt, j) => (
                <li key={j}>
                  <label>
                    <input
                      type="radio"
                      name={`q${i}`}
                      checked={answers[i] === j}
                      onChange={() => selectAnswer(i, j)}
                    />
                    {opt}
                  </label>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
      {error && <p className="error">{error}</p>}
      <button onClick={handleSubmit} disabled={submitting}>
        {submitting ? "Submitting..." : "Submit"}
      </button>
    </div>
  );
}
