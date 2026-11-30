import { Injectable, OnModuleInit } from '@nestjs/common';
import { EventBus } from '../events/event-bus.service';
import { EnrollmentsService } from './enrollments.service';

@Injectable()
export class EnrollmentsConsumer implements OnModuleInit {
  constructor(
    private bus: EventBus,
    private service: EnrollmentsService,
  ) {}

  async onModuleInit() {
    await this.bus.subscribe('enrollments.inscripcion_creada', 'inscripcion.creada', (payload) =>
      this.service.onEnrollmentCreated(payload),
    );
    await this.bus.subscribe('enrollments.pago_confirmado', 'pago.confirmado', (payload) =>
      this.service.onPaymentConfirmed(payload),
    );
  }
}