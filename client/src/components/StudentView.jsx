import { useEffect, useState } from "react";
import { api } from "../api.js";
import QuizTaker from "./QuizTaker.jsx";

export default function StudentView() {
  const [quizzes, setQuizzes] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .listQuizzes()
      .then((data) => setQuizzes(data.sort((a, b) => b.createdAt - a.createdAt)))
      .catch((err) => setError(err.message));
  }, []);

  if (selectedId) {
    return <QuizTaker quizId={selectedId} onExit={() => setSelectedId(null)} />;
  }

  return (
    <div className="student-view card">
      <h2>Pick a quiz</h2>
      {error && <p className="error">{error}</p>}
      {quizzes.length === 0 && <p>No quizzes have been published yet - check back soon!</p>}
      <ul className="quiz-list">
        {quizzes.map((q) => (
          <li key={q.id}>
            <button className="link-button" onClick={() => setSelectedId(q.id)}>
              {q.topic} <span className="tag">{q.gradeBand}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
