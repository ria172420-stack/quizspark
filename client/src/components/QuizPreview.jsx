export default function QuizPreview({ quiz }) {
  return (
    <div className="quiz-preview">
      <p className="meta">
        <strong>{quiz.topic}</strong> &middot; {quiz.gradeBand}
      </p>
      <ol>
        {quiz.questions.map((q, i) => (
          <li key={i}>
            <p className="question-text">{q.question}</p>
            <ul className="options">
              {q.options.map((opt, j) => (
                <li key={j} className={j === q.correctIndex ? "correct" : ""}>
                  {opt}
                  {j === q.correctIndex && <span className="badge">correct</span>}
                </li>
              ))}
            </ul>
            <p className="explanation">{q.explanation}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
