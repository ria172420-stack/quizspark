import { useState } from "react";
import TeacherView from "./components/TeacherView.jsx";
import StudentView from "./components/StudentView.jsx";

export default function App() {
  const [view, setView] = useState("teacher");

  return (
    <div className="app">
      <header className="app-header">
        <h1>QuizSpark</h1>
        <nav>
          <button
            className={view === "teacher" ? "active" : ""}
            onClick={() => setView("teacher")}
          >
            Teacher
          </button>
          <button
            className={view === "student" ? "active" : ""}
            onClick={() => setView("student")}
          >
            Student
          </button>
        </nav>
      </header>
      <main>{view === "teacher" ? <TeacherView /> : <StudentView />}</main>
    </div>
  );
}
