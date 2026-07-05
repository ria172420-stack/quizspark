import { useEffect, useState } from "react";
import { api } from "../api.js";

export default function AttemptsList({ quizId }) {
  const [attempts, setAttempts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api
      .getAttempts(quizId)
      .then((data) => {
        if (!cancelled) setAttempts(data);
      })
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [quizId]);

  if (loading) return <p className="muted">Loading attempts...</p>;
  if (attempts.length === 0) return <p className="muted">No attempts yet.</p>;

  return (
    <table className="attempts-table">
      <thead>
        <tr>
          <th>Student</th>
          <th>Score</th>
          <th>When</th>
        </tr>
      </thead>
      <tbody>
        {attempts.map((a) => (
          <tr key={a.id}>
            <td>{a.studentName}</td>
            <td>
              {a.score} / {a.total}
            </td>
            <td>{new Date(a.createdAt).toLocaleString()}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
