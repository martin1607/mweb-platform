import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { EventBus } from '../events/event-bus.service';
import { CatalogClient } from './catalog.client';
import { Payment } from './entities';
import { PaymentsService } from './payments.service';

describe('PaymentsService', () => {
  let service: PaymentsService;

  const payments = {
    find: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn((x) => x),
    save: jest.fn(async (x) => ({ id: 'p1', createdAt: new Date(), ...x })),
  };
  const catalog = { getCourse: jest.fn() };
  const bus = { publish: jest.fn() };

  const alumno = { userId: 'u1', email: 'marta@test.com', name: 'Marta', role: 'alumno' };
  const otro = { userId: 'u2', email: 'pedro@test.com', name: 'Pedro', role: 'alumno' };
  const course = { id: 'c1', title: 'NestJS', price: 49.99, instructorId: 'i1', lessonIds: ['l1', 'l2'] };

  const paymentRow = (extra: object = {}) => ({
    id: 'p1',
    userId: 'u1',
    userName: 'Marta',
    userEmail: 'marta@test.com',
    courseId: 'c1',
    courseTitle: 'NestJS',
    instructorId: 'i1',
    amount: 49.99,
    status: 'pendiente',
    createdAt: new Date(),
    paidAt: null,
    ...extra,
  });

  beforeEach(async () => {
    jest.clearAllMocks();
    const mod = await Test.createTestingModule({
      providers: [
        PaymentsService,
        { provide: getRepositoryToken(Payment), useValue: payments },
        { provide: CatalogClient, useValue: catalog },
        { provide: EventBus, useValue: bus },
      ],
    }).compile();
    service = mod.get(PaymentsService);
  });

  it('crea un pago pendiente con el precio del curso', async () => {
    catalog.getCourse.mockResolvedValue(course);
    payments.find.mockResolvedValue([]);
    const res = await service.create(alumno, 'c1');
    expect(res.status).toBe('pendiente');
    expect(res.amount).toBe(49.99);
    expect(bus.publish).not.toHaveBeenCalled();
  });

  it('un instructor no puede comprar su propio curso', async () => {
    catalog.getCourse.mockResolvedValue(course);
    const instructor = { ...alumno, userId: 'i1', role: 'instructor' };
    await expect(service.create(instructor, 'c1')).rejects.toBeInstanceOf(BadRequestException);
  });

  it('no permite comprar dos veces un curso ya pagado', async () => {
    catalog.getCourse.mockResolvedValue(course);
    payments.find.mockResolvedValue([paymentRow({ status: 'pagado' })]);
    await expect(service.create(alumno, 'c1')).rejects.toBeInstanceOf(ConflictException);
  });

  it('reutiliza el pago pendiente existente', async () => {
    catalog.getCourse.mockResolvedValue(course);
    payments.find.mockResolvedValue([paymentRow()]);
    const res = await service.create(alumno, 'c1');
    expect(res.paymentId).toBe('p1');
    expect(payments.save).not.toHaveBeenCalled();
  });

  it('al confirmar pasa a pagado y publica pago.confirmado con las lecciones', async () => {
    payments.findOne.mockResolvedValue(paymentRow());
    catalog.getCourse.mockResolvedValue(course);
    const res = await service.confirm(alumno, 'p1');
    expect(res.status).toBe('pagado');
    expect(res.paidAt).toBeInstanceOf(Date);
    expect(bus.publish).toHaveBeenCalledWith(
      'pago.confirmado',
      expect.objectContaining({
        paymentId: 'p1',
        userId: 'u1',
        courseId: 'c1',
        lessonIds: ['l1', 'l2'],
      }),
    );
  });

  it('confirmar de nuevo un pago ya pagado reenvía el evento sin cobrar otra vez', async () => {
    payments.findOne.mockResolvedValue(paymentRow({ status: 'pagado', paidAt: new Date() }));
    catalog.getCourse.mockResolvedValue(course);
    await service.confirm(alumno, 'p1');
    expect(payments.save).not.toHaveBeenCalled();
    expect(bus.publish).toHaveBeenCalledTimes(1);
  });

  it('otro usuario no puede confirmar un pago ajeno', async () => {
    payments.findOne.mockResolvedValue(paymentRow());
    await expect(service.confirm(otro, 'p1')).rejects.toBeInstanceOf(ForbiddenException);
    expect(bus.publish).not.toHaveBeenCalled();
  });

  it('un pago cancelado no se puede confirmar', async () => {
    payments.findOne.mockResolvedValue(paymentRow({ status: 'cancelado' }));
    await expect(service.confirm(alumno, 'p1')).rejects.toBeInstanceOf(BadRequestException);
  });

  it('si falla RabbitMQ avisa para reintentar, pero el pago queda registrado', async () => {
    payments.findOne.mockResolvedValue(paymentRow());
    catalog.getCourse.mockResolvedValue(course);
    bus.publish.mockRejectedValueOnce(new Error('rabbit caído'));
    await expect(service.confirm(alumno, 'p1')).rejects.toBeInstanceOf(ServiceUnavailableException);
    expect(payments.save).toHaveBeenCalled();
  });
});