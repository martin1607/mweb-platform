import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, Repository } from 'typeorm';
import type { AuthUser } from '../auth/roles';
import { EventBus } from '../events/event-bus.service';
import { CatalogClient } from './catalog.client';
import { Payment } from './entities';
import { PaymentPolicy } from './payment.policy';

@Injectable()
export class PaymentsService {
  constructor(
    @InjectRepository(Payment) private payments: Repository<Payment>,
    private catalog: CatalogClient,
    private bus: EventBus,
  ) {}

  private toView(p: Payment) {
    return {
      paymentId: p.id,
      courseId: p.courseId,
      courseTitle: p.courseTitle,
      amount: p.amount,
      status: p.status,
      createdAt: p.createdAt,
      paidAt: p.paidAt,
    };
  }

  private async findPayment(id: string) {
    const p = await this.payments.findOne({ where: { id } });
    if (!p) throw new NotFoundException('Pago no encontrado');
    return p;
  }

  // ───────── alumno ─────────
  async create(user: AuthUser, courseId: string) {
    const course = await this.catalog.getCourse(courseId);

    if (course.instructorId === user.userId) {
      throw new BadRequestException('No puedes comprar tu propio curso');
    }

    const mine = await this.payments.find({ where: { userId: user.userId, courseId } });
    if (mine.some((p) => p.status === 'pagado')) {
      throw new ConflictException('Ya compraste este curso');
    }
    const pending = mine.find((p) => p.status === 'pendiente');
    if (pending) return this.toView(pending);

    const saved = await this.payments.save(
      this.payments.create({
        userId: user.userId,
        userName: user.name,
        userEmail: user.email,
        courseId: course.id,
        courseTitle: course.title,
        instructorId: course.instructorId,
        amount: course.price,
        status: 'pendiente',
        paidAt: null,
      }),
    );
    return this.toView(saved);
  }

  /** Simula el cobro. Si ya está pagado, solo reenvía el evento (reintento seguro). */
  async confirm(user: AuthUser, id: string) {
    const p = await this.findPayment(id);
    if (p.userId !== user.userId) throw new ForbiddenException('Este pago no es tuyo');
    if (!PaymentPolicy.canConfirm(p.status)) {
      throw new BadRequestException(`El pago está ${p.status} y no se puede confirmar`);
    }

    // Se consulta antes de cobrar: si Catálogo está caído, el pago sigue pendiente
    const course = await this.catalog.getCourse(p.courseId);

    if (p.status === 'pendiente') {
      p.status = 'pagado';
      p.paidAt = new Date();
      await this.payments.save(p);
    }

    try {
      await this.bus.publish('pago.confirmado', {
        paymentId: p.id,
        userId: p.userId,
        userName: p.userName,
        userEmail: p.userEmail,
        courseId: p.courseId,
        courseTitle: course.title,
        instructorId: p.instructorId,
        lessonIds: course.lessonIds,
        amount: p.amount,
        occurredAt: new Date().toISOString(),
      });
    } catch {
      throw new ServiceUnavailableException(
        'Tu pago quedó registrado, pero no se pudo notificar. Vuelve a confirmar para reintentar.',
      );
    }
    return this.toView(p);
  }

  async cancel(user: AuthUser, id: string) {
    const p = await this.findPayment(id);
    if (p.userId !== user.userId) throw new ForbiddenException('Este pago no es tuyo');
    if (!PaymentPolicy.canCancel(p.status)) {
      throw new BadRequestException(`El pago está ${p.status} y no se puede cancelar`);
    }
    p.status = 'cancelado';
    await this.payments.save(p);
    return this.toView(p);
  }

  async mine(user: AuthUser) {
    const list = await this.payments.find({
      where: { userId: user.userId },
      order: { createdAt: 'DESC' },
    });
    return list.map((p) => this.toView(p));
  }

  // ───────── instructor ─────────
  async sales(user: AuthUser) {
    const where: FindOptionsWhere<Payment> =
      user.role === 'admin' ? { status: 'pagado' } : { instructorId: user.userId, status: 'pagado' };
    const list = await this.payments.find({ where, order: { paidAt: 'DESC' } });
    return {
      ...PaymentPolicy.summarize(list),
      recent: list.slice(0, 20).map((p) => ({
        ...this.toView(p),
        userName: p.userName,
        userEmail: p.userEmail,
      })),
    };
  }
}