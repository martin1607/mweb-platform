import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { EventBus } from '../events/event-bus.service';
import { AssessmentsService } from './assessments.service';
import { CatalogClient } from './catalog.client';
import { Attempt, Quiz } from './entities';

describe('AssessmentsService', () => {
  let service: AssessmentsService;

  const quizzes = { findOne: jest.fn(), save: jest.fn(async (x) => x), create: jest.fn((x) => x), find: jest.fn(), delete: jest.fn() };
  const attempts = {
    count: jest.fn(),
    find: jest.fn(),
    create: jest.fn((x) => x),
    save: jest.fn(async (x) => ({ id: 'a1', ...x })),
  };
  const catalog = { getCourse: jest.fn() };
  const bus = { publish: jest.fn() };

  const owner = { userId: 'i1', email: 'ana@test.com', name: 'Ana', role: 'instructor' };
  const other = { userId: 'i2', email: 'bruno@test.com', name: 'Bruno', role: 'instructor' };
  const alumno = { userId: 'u1', email: 'luis@test.com', name: 'Luis', role: 'alumno' };

  const quizRow = (extra: object = {}) => ({
    id: 'z1',
    courseId: 'c1',
    lessonId: 'l1',
    instructorId: 'i1',
    title: 'Quiz',
    passingScore: 70,
    maxAttempts: null,
    questions: [
      { id: 'q1', text: 'a', options: [{ id: 'o1a', text: 'x' }, { id: 'o1b', text: 'y' }], correctOptionId: 'o1b' },
      { id: 'q2', text: 'b', options: [{ id: 'o2a', text: 'x' }, { id: 'o2b', text: 'y' }], correctOptionId: 'o2a' },
    ],
    ...extra,
  });

  const allRight = [
    { questionId: 'q1', optionId: 'o1b' },
    { questionId: 'q2', optionId: 'o2a' },
  ];
  const allWrong = [
    { questionId: 'q1', optionId: 'o1a' },
    { questionId: 'q2', optionId: 'o2b' },
  ];

  beforeEach(async () => {
    jest.clearAllMocks();
    const mod = await Test.createTestingModule({
      providers: [
        AssessmentsService,
        { provide: getRepositoryToken(Quiz), useValue: quizzes },
        { provide: getRepositoryToken(Attempt), useValue: attempts },
        { provide: CatalogClient, useValue: catalog },
        { provide: EventBus, useValue: bus },
      ],
    }).compile();
    service = mod.get(AssessmentsService);
  });

  it('un instructor ajeno no puede crear quizzes en el curso', async () => {
    catalog.getCourse.mockResolvedValue({ id: 'c1', title: 'X', instructorId: 'i1' });
    await expect(
      service.createQuiz(
        { courseId: 'c1', title: 'Quiz', questions: [{ text: 'Pregunta', options: [{ text: 'a' }, { text: 'b' }], correctIndex: 0 }] },
        other,
      ),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('rechaza una respuesta correcta fuera de rango', async () => {
    catalog.getCourse.mockResolvedValue({ id: 'c1', title: 'X', instructorId: 'i1' });
    await expect(
      service.createQuiz(
        { courseId: 'c1', title: 'Quiz', questions: [{ text: 'Pregunta', options: [{ text: 'a' }, { text: 'b' }], correctIndex: 5 }] },
        owner,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('crea el quiz y guarda la opción correcta', async () => {
    catalog.getCourse.mockResolvedValue({ id: 'c1', title: 'X', instructorId: 'i1' });
    const res: any = await service.createQuiz(
      { courseId: 'c1', title: 'Quiz', questions: [{ text: 'Pregunta', options: [{ text: 'a' }, { text: 'b' }], correctIndex: 1 }] },
      owner,
    );
    expect(res.passingScore).toBe(70);
    expect(res.questions[0].correctOptionId).toBe(res.questions[0].options[1].id);
  });

  it('la vista del alumno no incluye la respuesta correcta', async () => {
    quizzes.findOne.mockResolvedValue(quizRow());
    const res: any = await service.getPublic('z1');
    expect(JSON.stringify(res)).not.toContain('correctOptionId');
    expect(res.questions[0].options).toHaveLength(2);
  });

  it('al aprobar por primera vez publica quiz.aprobado', async () => {
    quizzes.findOne.mockResolvedValue(quizRow());
    attempts.count.mockResolvedValue(0);
    const res = await service.submit(alumno, 'z1', allRight);
    expect(res.score).toBe(100);
    expect(res.passed).toBe(true);
    expect(bus.publish).toHaveBeenCalledWith(
      'quiz.aprobado',
      expect.objectContaining({ quizId: 'z1', userId: 'u1', score: 100 }),
    );
  });

  it('si reprueba no publica evento', async () => {
    quizzes.findOne.mockResolvedValue(quizRow());
    attempts.count.mockResolvedValue(0);
    const res = await service.submit(alumno, 'z1', allWrong);
    expect(res.passed).toBe(false);
    expect(bus.publish).not.toHaveBeenCalled();
  });

  it('aprobar de nuevo no repite el evento', async () => {
    quizzes.findOne.mockResolvedValue(quizRow());
    attempts.count.mockResolvedValue(1); // ya tiene intentos y uno aprobado
    const res = await service.submit(alumno, 'z1', allRight);
    expect(res.passed).toBe(true);
    expect(bus.publish).not.toHaveBeenCalled();
  });

  it('bloquea cuando se alcanza el máximo de intentos', async () => {
    quizzes.findOne.mockResolvedValue(quizRow({ maxAttempts: 2 }));
    attempts.count.mockResolvedValue(2);
    await expect(service.submit(alumno, 'z1', allRight)).rejects.toBeInstanceOf(ForbiddenException);
    expect(attempts.save).not.toHaveBeenCalled();
  });
});