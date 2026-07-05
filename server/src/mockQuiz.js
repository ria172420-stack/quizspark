// Mock generator used in place of the real Claude call.
//
// Why this exists: even Gemini's free tier needs an API key set up, and
// iterating on the UI (buttons, states, the publish/take/score flow) doesn't need a real model call every time. This returns a
// structurally valid quiz instantly and for free, so the rest of the app can
// be built and demoed without spending API credits. Swap MOCK_MODE=false
// (or just remove it from .env) once you have a funded key and want the real
// AI-generated questions.
export function mockGenerateQuiz(topic, gradeBand) {
  const questions = Array.from({ length: 5 }, (_, i) => {
    const correctIndex = i % 4; // vary which option is correct, like the real prompt asks for
    const options = ["Option A", "Option B", "Option C", "Option D"];
    options[correctIndex] = `${topic} - correct answer ${i + 1}`;
    return {
      question: `[MOCK] Sample ${gradeBand} question ${i + 1} about ${topic}?`,
      options,
      correctIndex,
      explanation: `[MOCK] This is a placeholder explanation for question ${i + 1}. Replace with a funded API key for real Claude-generated content.`,
    };
  });
  return { topic, gradeBand, questions };
}
