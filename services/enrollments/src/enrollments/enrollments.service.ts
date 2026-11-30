import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import type { AuthUser } from '../auth/roles';
import { EventBus } from '../events/event-bus.service';
import { CatalogClient } from './catalog.client';
import { Enrollment, Progress } from './entities';
import { ProgresoPolicy } from './progreso.policy';

type ProgressData = Pick<Progress, 'completedLessonIds' | 'percent' | 'completedAt'>;

interface NewEnrollment {
  userId: string;
  userName: string;
  userEmail: string;
  courseId: string;
  courseTitle: string;
  instructorId: string;
  lessonIds: string[];
}

export interface PaymentConfirmedEvent extends NewEnrollment {
  paymentId: string;
}

@Injectable()
export class EnrollmentsService {
  private log = new Logger(EnrollmentsService.name);

  constructor(
    @InjectRepository(Enrollment) private enrollments: Repository<Enrollment>,
    @InjectRepository(Progress) private progress: Repository<Progress>,
    private catalog: CatalogClient,
    private bus: EventBus,
  ) {}

  // ───────── helpers ─────────
  /** Publica sin romper la petición: el dato ya quedó guardado. */
  private async emit(routingKey: string, payload: unknown) {
    try {
      await this.bus.publish(routingKey, payload);
    } catch (e) {
      this.log.error(`No se pudo publicar ${routingKey}: ${(e as Error).message}`);
    }
  }

  private toView(e: Enrollment, p: ProgressData) {
    return {
      enrollmentId: e.id,
      courseId: e.courseId,
      courseTitle: e.courseTitle,
      enrolledAt: e.createdAt,
      totalLessons: e.lessonIds.length,
      completedLessonIds: p.completedLessonIds,
      percent: p.percent,
      completed: ProgresoPolicy.isComplete(p.percent),
      completedAt: p.completedAt,
    };
  }

  private async findMine(userId: string, courseId: string) {
    const e = await this.enrollments.findOne({ where: { userId, courseId } });
    if (!e) throw new NotFoundException('No estás inscrito en este curso');
    return e;
  }

  /** Idempotente: la usan el consumidor del evento y las lecciones completadas. */
  private async ensureProgress(enrollmentId: string): Promise<Progress> {
    const found = await this.progress.findOne({ where: { enrollmentId } });
    if (found) return found;
    try {
      return await this.progress.save(
        this.progress.create({ enrollmentId, completedLessonIds: [], percent: 0, completedAt: null }),
      );
    } catch {
      // otra petición lo creó al mismo tiempo (índice único)
      return this.progress.findOneOrFail({ where: { enrollmentId } });
    }
  }

  /** Guarda la inscripción y publica inscripcion.creada. */
  private async createEnrollment(data: NewEnrollment) {
    const enrollment = await this.enrollments.save(this.enrollments.create({ ...data }));

    await this.emit('inscripcion.creada', {
      enrollmentId: enrollment.id,
      userId: enrollment.userId,
      courseId: enrollment.courseId,
      instructorId: enrollment.instructorId,
      totalLessons: enrollment.lessonIds.length,
      occurredAt: new Date().toISOString(),
    });
    return enrollment;
  }

  // ───────── inscripción ─────────
  /** Inscripción directa: solo para cursos gratuitos. Los de pago entran por el evento pago.confirmado. */
  async enroll(user: AuthUser, courseId: string) {
    const course = await this.catalog.getCourse(courseId);

    if (course.instructorId === user.userId) {
      throw new BadRequestException('No puedes inscribirte en tu propio curso');
    }
    if (course.price > 0) {
      throw new HttpException(
        'Este curso es de pago: realiza la compra para inscribirte',
        HttpStatus.PAYMENT_REQUIRED,
      );
    }
    const exists = await this.enrollments.findOne({ where: { userId: user.userId, courseId } });
    if (exists) throw new ConflictException('Ya estás inscrito en este curso');

    const enrollment = await this.createEnrollment({
      userId: user.userId,
      userName: user.name,
      userEmail: user.email,
      courseId: course.id,
      courseTitle: course.title,
      instructorId: course.instructorId,
      lessonIds: course.lessonIds,
    });

    return {
      enrollmentId: enrollment.id,
      courseId: enrollment.courseId,
      courseTitle: enrollment.courseTitle,
      totalLessons: enrollment.lessonIds.length,
    };
  }

  /** Manejador de pago.confirmado → inscribe al alumno. Idempotente. */
  async onPaymentConfirmed(payload: PaymentConfirmedEvent) {
    const exists = await this.enrollments.findOne({
      where: { userId: payload.userId, courseId: payload.courseId },
    });
    if (exists) {
      this.log.log(`El usuario ${payload.userId} ya estaba inscrito en ${payload.courseId}; evento ignorado`);
      return;
    }

    try {
      await this.createEnrollment({
        userId: payload.userId,
        userName: payload.userName,
        userEmail: payload.userEmail,
        courseId: payload.courseId,
        courseTitle: payload.courseTitle,
        instructorId: payload.instructorId,
        lessonIds: payload.lessonIds,
      });
      this.log.log(`Inscripción creada por el pago ${payload.paymentId}`);
    } catch (e) {
      // Si dos eventos llegan a la vez, el índice único rechaza el segundo: no es un error real
      const nowExists = await this.enrollments.findOne({
        where: { userId: payload.userId, courseId: payload.courseId },
      });
      if (!nowExists) throw e;
    }
  }

  /** Manejador del evento inscripcion.creada → crea el registro de progreso. */
  async onEnrollmentCreated(payload: { enrollmentId: string }) {
    const exists = await this.enrollments.findOne({ where: { id: payload.enrollmentId } });
    if (!exists) {
      this.log.warn(`Inscripción ${payload.enrollmentId} no existe; evento ignorado`);
      return;
    }
    await this.ensureProgress(payload.enrollmentId);
    this.log.log(`Progreso creado para la inscripción ${payload.enrollmentId}`);
  }

  // ───────── progreso ─────────
  async completeLesson(user: AuthUser, courseId: string, lessonId: string) {
    const enrollment = await this.findMine(user.userId, courseId);

    if (!ProgresoPolicy.belongsToCourse(lessonId, enrollment.lessonIds)) {
      throw new BadRequestException('La lección no pertenece a este curso');
    }

    const progress = await this.ensureProgress(enrollment.id);

    if (!progress.completedLessonIds.includes(lessonId)) {
      progress.completedLessonIds = [...progress.completedLessonIds, lessonId];
      progress.percent = ProgresoPolicy.percent(progress.completedLessonIds, enrollment.lessonIds);

      const justCompleted = ProgresoPolicy.isComplete(progress.percent) && !progress.completedAt;
      if (justCompleted) progress.completedAt = new Date();

      await this.progress.save(progress);

      if (justCompleted) {
        await this.emit('curso.completado', {
          enrollmentId: enrollment.id,
          userId: enrollment.userId,
          userName: enrollment.userName,
          userEmail: enrollment.userEmail,
          courseId: enrollment.courseId,
          courseTitle: enrollment.courseTitle,
          instructorId: enrollment.instructorId,
          completedAt: progress.completedAt!.toISOString(),
        });
      }
    }
    return this.toView(enrollment, progress);
  }

  async getMyProgress(user: AuthUser, courseId: string) {
    const enrollment = await this.findMine(user.userId, courseId);
    const progress = await this.ensureProgress(enrollment.id);
    return this.toView(enrollment, progress);
  }

  async myCourses(user: AuthUser) {
    const list = await this.enrollments.find({
      where: { userId: user.userId },
      order: { createdAt: 'DESC' },
    });
    if (list.length === 0) return [];
    const progresses = await this.progress.find({ where: { enrollmentId: In(list.map((e) => e.id)) } });
    const byEnrollment = new Map(progresses.map((p) => [p.enrollmentId, p]));
    const empty: ProgressData = { completedLessonIds: [], percent: 0, completedAt: null };
    return list.map((e) => this.toView(e, byEnrollment.get(e.id) ?? empty));
  }

  /** Panel del instructor: alumnos de un curso y su avance. */
  async studentsOfCourse(courseId: string, user: AuthUser) {
    const list = await this.enrollments.find({ where: { courseId }, order: { createdAt: 'DESC' } });
    if (list.length === 0) return [];
    if (user.role !== 'admin' && list[0].instructorId !== user.userId) {
      throw new ForbiddenException('No eres el dueño de este curso');
    }
    const progresses = await this.progress.find({ where: { enrollmentId: In(list.map((e) => e.id)) } });
    const byEnrollment = new Map(progresses.map((p) => [p.enrollmentId, p]));
    return list.map((e) => {
      const p = byEnrollment.get(e.id);
      return {
        userId: e.userId,
        userName: e.userName,
        userEmail: e.userEmail,
        enrolledAt: e.createdAt,
        percent: p?.percent ?? 0,
        completed: ProgresoPolicy.isComplete(p?.percent ?? 0),
        completedAt: p?.completedAt ?? null,
      };
    });
  }
}