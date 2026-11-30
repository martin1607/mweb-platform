import { BadRequestException, ConflictException, HttpException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { EventBus } from '../events/event-bus.service';
import { CatalogClient } from './catalog.client';
import { EnrollmentsService } from './enrollments.service';
import { Enrollment, Progress } from './entities';

describe('EnrollmentsService', () => {
  let service: EnrollmentsService;

  const enrollments = { findOne: jest.fn(), save: jest.fn(), create: jest.fn((x) => x), find: jest.fn() };
  const progress = { findOne: jest.fn(), save: jest.fn(async (x) => x), create: jest.fn((x) => x), find: jest.fn() };
  const catalog = { getCourse: jest.fn() };
  const bus = { publish: jest.fn() };

  const alumno = { userId: 'u1', email: 'luis@test.com', name: 'Luis', role: 'alumno' };
  const course = { id: 'c1', title: 'NestJS', price: 0, instructorId: 'i1', lessonIds: ['l1', 'l2'] };
  const paidCourse = { ...course, price: 49.99 };

  const paymentEvent = {
    paymentId: 'p1',
    userId: 'u1',
    userName: 'Luis',
    userEmail: 'luis@test.com',
    courseId: 'c1',
    courseTitle: 'NestJS',
    instructorId: 'i1',
    lessonIds: ['l1', 'l2'],
  };

  const enrollmentRow = () => ({
    id: 'e1',
    userId: 'u1',
    userName: 'Luis',
    userEmail: 'luis@test.com',
    courseId: 'c1',
    courseTitle: 'NestJS',
    instructorId: 'i1',
    lessonIds: ['l1', 'l2'],
    createdAt: new Date(),
  });

  beforeEach(async () => {
    jest.clearAllMocks();
    const mod = await Test.createTestingModule({
      providers: [
        EnrollmentsService,
        { provide: getRepositoryToken(Enrollment), useValue: enrollments },
        { provide: getRepositoryToken(Progress), useValue: progress },
        { provide: CatalogClient, useValue: catalog },
        { provide: EventBus, useValue: bus },
      ],
    }).compile();
    service = mod.get(EnrollmentsService);
  });

  it('al inscribirse en un curso gratuito publica el evento inscripcion.creada', async () => {
    catalog.getCourse.mockResolvedValue(course);
    enrollments.findOne.mockResolvedValue(null);
    enrollments.save.mockImplementation(async (x) => ({ id: 'e1', ...x }));

    const res = await service.enroll(alumno, 'c1');

    expect(res.totalLessons).toBe(2);
    expect(bus.publish).toHaveBeenCalledWith(
      'inscripcion.creada',
      expect.objectContaining({ enrollmentId: 'e1', userId: 'u1', courseId: 'c1' }),
    );
  });

  it('un curso de pago no se puede inscribir directamente (402)', async () => {
    catalog.getCourse.mockResolvedValue(paidCourse);
    const err = await service.enroll(alumno, 'c1').catch((e) => e);
    expect(err).toBeInstanceOf(HttpException);
    expect(err.getStatus()).toBe(402);
    expect(enrollments.save).not.toHaveBeenCalled();
  });

  it('rechaza una inscripción duplicada', async () => {
    catalog.getCourse.mockResolvedValue(course);
    enrollments.findOne.mockResolvedValue({ id: 'e1' });
    await expect(service.enroll(alumno, 'c1')).rejects.toBeInstanceOf(ConflictException);
    expect(bus.publish).not.toHaveBeenCalled();
  });

  it('un instructor no puede inscribirse en su propio curso', async () => {
    catalog.getCourse.mockResolvedValue(course);
    const instructor = { ...alumno, userId: 'i1', role: 'instructor' };
    await expect(service.enroll(instructor, 'c1')).rejects.toBeInstanceOf(BadRequestException);
  });

  it('pago.confirmado crea la inscripción y publica inscripcion.creada', async () => {
    enrollments.findOne.mockResolvedValue(null);
    enrollments.save.mockImplementation(async (x) => ({ id: 'e1', ...x }));

    await service.onPaymentConfirmed(paymentEvent);

    expect(enrollments.save).toHaveBeenCalledTimes(1);
    expect(bus.publish).toHaveBeenCalledWith(
      'inscripcion.creada',
      expect.objectContaining({ enrollmentId: 'e1', userId: 'u1', courseId: 'c1', totalLessons: 2 }),
    );
  });

  it('pago.confirmado repetido no duplica la inscripción', async () => {
    enrollments.findOne.mockResolvedValue({ id: 'e1' });

    await service.onPaymentConfirmed(paymentEvent);

    expect(enrollments.save).not.toHaveBeenCalled();
    expect(bus.publish).not.toHaveBeenCalled();
  });

  it('rechaza completar una lección que no es del curso', async () => {
    enrollments.findOne.mockResolvedValue(enrollmentRow());
    await expect(service.completeLesson(alumno, 'c1', 'otra')).rejects.toBeInstanceOf(BadRequestException);
  });

  it('completar una lección intermedia sube el % y no emite curso.completado', async () => {
    enrollments.findOne.mockResolvedValue(enrollmentRow());
    progress.findOne.mockResolvedValue({ enrollmentId: 'e1', completedLessonIds: [], percent: 0, completedAt: null });

    const res = await service.completeLesson(alumno, 'c1', 'l1');

    expect(res.percent).toBe(50);
    expect(res.completed).toBe(false);
    expect(bus.publish).not.toHaveBeenCalled();
  });

  it('al completar la última lección llega a 100% y emite curso.completado una sola vez', async () => {
    enrollments.findOne.mockResolvedValue(enrollmentRow());
    progress.findOne.mockResolvedValue({ enrollmentId: 'e1', completedLessonIds: ['l1'], percent: 50, completedAt: null });

    const res = await service.completeLesson(alumno, 'c1', 'l2');

    expect(res.percent).toBe(100);
    expect(res.completed).toBe(true);
    expect(bus.publish).toHaveBeenCalledTimes(1);
    expect(bus.publish).toHaveBeenCalledWith(
      'curso.completado',
      expect.objectContaining({ enrollmentId: 'e1', userName: 'Luis', courseTitle: 'NestJS' }),
    );

    // repetir la misma lección no vuelve a emitir
    await service.completeLesson(alumno, 'c1', 'l2');
    expect(bus.publish).toHaveBeenCalledTimes(1);
  });

  it('completar dos veces la misma lección no cuenta doble', async () => {
    enrollments.findOne.mockResolvedValue(enrollmentRow());
    progress.findOne.mockResolvedValue({ enrollmentId: 'e1', completedLessonIds: ['l1'], percent: 50, completedAt: null });

    const res = await service.completeLesson(alumno, 'c1', 'l1');

    expect(res.percent).toBe(50);
    expect(progress.save).not.toHaveBeenCalled();
  });
});