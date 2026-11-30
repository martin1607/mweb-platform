import { Injectable, OnModuleInit } from '@nestjs/common';
import { EventBus } from '../events/event-bus.service';
import { CertificatesService } from './certificates.service';

@Injectable()
export class CertificatesConsumer implements OnModuleInit {
  constructor(
    private bus: EventBus,
    private service: CertificatesService,
  ) {}

  async onModuleInit() {
    await this.bus.subscribe('certificates.curso_completado', 'curso.completado', (payload) =>
      this.service.onCourseCompleted(payload),
    );
  }
}