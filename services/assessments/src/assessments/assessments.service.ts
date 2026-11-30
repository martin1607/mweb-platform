import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'crypto';
import { Repository } from 'typeorm';
import type { AuthUser } from '../auth/roles';
import { EventBus } from '../events/event-bus.service';
import { CatalogClient } from './catalog.client';
import { CreateQuizDto } from './dto';
import { AnswerData, Attempt, Quiz } from './entities';
import { QuizPolicy } from './quiz.policy';

@Injectable()
export class AssessmentsService {
  private log = new Logger(AssessmentsService.name);

  constructor(
    @InjectRepository(Quiz) private quizzes: Repository<Quiz>,
    @InjectRepository(Attempt) private attempts: Repository<Attempt>,
    private catalog: CatalogClient,
    private bus: EventBus,
  ) {}

  // ───────── helpers ─────────
  private async emit(routingKey: string, payload: unknown) {
    try {
      await this.bus.publish(routingKey, payload);
    } catch (e) {
      this.log.error(`No se pudo publicar ${routingKey}: ${(e as Error).message}`);
    }
  }

  private async findQuiz(id: string) {
    const quiz = await this.quizzes.findOne({ where: { id } });
    if (!quiz) throw new NotFoundException('Quiz no encontrado');
    return quiz;
  }

  private assertOwner(quiz: Quiz, user: AuthUser) {
    if (user.role !== 'admin' && quiz.instructorId !== user.userId) {
      throw new ForbiddenException('No eres el dueño de este quiz');
    }
  }

  /** Vista para el alumno: nunca incluye la respuesta correcta. */
  private toPublic(quiz: Quiz) {
    return {
      id: quiz.id,
      courseId: quiz.courseId,
      lessonId: quiz.lessonId,
      title: quiz.title,
      passingScore: quiz.passingScore,
      maxAttempts: quiz.maxAttempts,
      questions: quiz.questions.map((q) => ({
        id: q.id,
        text: q.text,
        options: q.options.map((o) => ({ id: o.id, text: o.text })),
      })),
    };
  }

  // ───────── instructor ─────────
  async createQuiz(dto: CreateQuizDto, user: AuthUser, authHeader?: string) {
    const course = await this.catalog.getCourse(dto.courseId, authHeader);
    if (user.role !== 'admin' && course.instructorId !== user.userId) {
      throw new ForbiddenException('No eres el dueño de este curso');
    }

    for (const q of dto.questions) {
      if (q.correctIndex >= q.options.length) {
        throw new BadRequestException(
          `La pregunta "${q.text}" tiene una respuesta correcta fuera de rango`,
        );
      }
    }

    const questions = dto.questions.map((q) => {
      const options = q.options.map((o) => ({ id: randomUUID(), text: o.text }));
      return {
        id: randomUUID(),
        text: q.text,
        options,
        correctOptionId: options[q.correctIndex].id,
      };
    });

    return this.quizzes.save(
      this.quizzes.create({
        courseId: course.id,
        lessonId: dto.lessonId ?? null,
        instructorId: course.instructorId,
        title: dto.title,
        passingScore: dto.passingScore ?? 70,
        maxAttempts: dto.maxAttempts ?? null,
        questions,
      }),
    );
  }

  /** Vista completa con respuestas correctas, solo para el dueño. */
  async getFull(id: string, user: AuthUser) {
    const quiz = await this.findQuiz(id);
    this.assertOwner(quiz, user);
    return quiz;
  }

  async deleteQuiz(id: string, user: AuthUser) {
    const quiz = await this.findQuiz(id);
    this.assertOwner(quiz, user);
    await this.quizzes.delete(id);
    return { ok: true };
  }

  // ───────── alumno ─────────
  async getPublic(id: string) {
    return this.toPublic(await this.findQuiz(id));
  }

  async listByCourse(courseId: string) {
    const list = await this.quizzes.find({ where: { courseId }, order: { createdAt: 'ASC' } });
    return list.map((q) => ({
      id: q.id,
      lessonId: q.lessonId,
      title: q.title,
      passingScore: q.passingScore,
      maxAttempts: q.maxAttempts,
      totalQuestions: q.questions.length,
    }));
  }

  async submit(user: AuthUser, quizId: string, answers: AnswerData[]) {
    const quiz = await this.findQuiz(quizId);

    const used = await this.attempts.count({ where: { quizId, userId: user.userId } });
    if (quiz.maxAttempts && used >= quiz.maxAttempts) {
      throw new ForbiddenException('Alcanzaste el máximo de intentos de este quiz');
    }

    const { correct, total, score } = QuizPolicy.grade(quiz.questions, answers);
    const passed = QuizPolicy.isPassed(score, quiz.passingScore);

    const alreadyPassed = passed
      ? (await this.attempts.count({ where: { quizId, userId: user.userId, passed: true } })) > 0
      : false;

    const attempt = await this.attempts.save(
      this.attempts.create({ quizId, userId: user.userId, answers, score, correct, total, passed }),
    );

    // Solo la primera vez que aprueba
    if (passed && !alreadyPassed) {
      await this.emit('quiz.aprobado', {
        quizId: quiz.id,
        lessonId: quiz.lessonId,
        courseId: quiz.courseId,
        userId: user.userId,
        score,
        occurredAt: new Date().toISOString(),
      });
    }

    const attemptsUsed = used + 1;
    return {
      attemptId: attempt.id,
      score,
      correct,
      total,
      passed,
      passingScore: quiz.passingScore,
      attemptsUsed,
      attemptsLeft: quiz.maxAttempts ? Math.max(quiz.maxAttempts - attemptsUsed, 0) : null,
    };
  }

  async myAttempts(user: AuthUser, quizId: string) {
    await this.findQuiz(quizId);
    const list = await this.attempts.find({
      where: { quizId, userId: user.userId },
      order: { createdAt: 'DESC' },
    });
    return list.map((a) => ({
      attemptId: a.id,
      score: a.score,
      correct: a.correct,
      total: a.total,
      passed: a.passed,
      createdAt: a.createdAt,
    }));
  }
}