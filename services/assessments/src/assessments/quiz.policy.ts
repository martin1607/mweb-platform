import type { AnswerData, QuestionData } from './entities';

/** Reglas puras de calificación (sin base de datos ni Nest). */
export class QuizPolicy {
  /**
   * Una pregunta cuenta como correcta solo si hay una respuesta
   * con la opción correcta. Sin responder = incorrecta.
   * Si hay respuestas repetidas para una pregunta, vale la última.
   * Nota en porcentaje entero, redondeada al más cercano.
   */
  static grade(questions: QuestionData[], answers: AnswerData[]) {
    const byQuestion = new Map<string, string>();
    for (const a of answers) byQuestion.set(a.questionId, a.optionId);

    const total = questions.length;
    const correct = questions.filter((q) => byQuestion.get(q.id) === q.correctOptionId).length;
    const score = total === 0 ? 0 : Math.round((correct * 100) / total);
    return { correct, total, score };
  }

  static isPassed(score: number, passingScore: number): boolean {
    return score >= passingScore;
  }
}