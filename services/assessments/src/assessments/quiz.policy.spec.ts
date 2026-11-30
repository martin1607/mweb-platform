import { QuizPolicy } from './quiz.policy';

describe('QuizPolicy', () => {
  const questions = [
    { id: 'q1', text: 'a', options: [{ id: 'o1a', text: 'x' }, { id: 'o1b', text: 'y' }], correctOptionId: 'o1b' },
    { id: 'q2', text: 'b', options: [{ id: 'o2a', text: 'x' }, { id: 'o2b', text: 'y' }], correctOptionId: 'o2a' },
  ];

  it('califica todo correcto como 100', () => {
    const r = QuizPolicy.grade(questions, [
      { questionId: 'q1', optionId: 'o1b' },
      { questionId: 'q2', optionId: 'o2a' },
    ]);
    expect(r).toEqual({ correct: 2, total: 2, score: 100 });
  });

  it('una correcta de dos da 50', () => {
    const r = QuizPolicy.grade(questions, [
      { questionId: 'q1', optionId: 'o1b' },
      { questionId: 'q2', optionId: 'o2b' },
    ]);
    expect(r.score).toBe(50);
  });

  it('sin responder cuenta como incorrecta', () => {
    expect(QuizPolicy.grade(questions, []).score).toBe(0);
  });

  it('ignora preguntas inexistentes y vale la última respuesta repetida', () => {
    const r = QuizPolicy.grade(questions, [
      { questionId: 'q1', optionId: 'o1a' },
      { questionId: 'q1', optionId: 'o1b' },
      { questionId: 'fantasma', optionId: 'z' },
    ]);
    expect(r.correct).toBe(1);
  });

  it('aprueba con nota igual o mayor al mínimo', () => {
    expect(QuizPolicy.isPassed(70, 70)).toBe(true);
    expect(QuizPolicy.isPassed(69, 70)).toBe(false);
  });
});