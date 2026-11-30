import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { AuthUser } from '../auth/roles';
import { EventBus } from '../events/event-bus.service';
import { CertificatePolicy } from './certificate.policy';
import { EnrollmentsClient } from './enrollments.client';
import { Certificate } from './entities';
import { PdfService } from './pdf.service';
import { StorageService } from './storage.service';

export interface IssueData {
  enrollmentId: string;
  userId: string;
  userName: string;
  courseId: string;
  courseTitle: string;
  completedAt: Date;
}

export interface CourseCompletedEvent {
  enrollmentId: string;
  userId: string;
  userName: string;
  courseId: string;
  courseTitle: string;
  completedAt: string;
}

@Injectable()
export class CertificatesService {
  private log = new Logger(CertificatesService.name);

  constructor(
    @InjectRepository(Certificate) private certs: Repository<Certificate>,
    private pdf: PdfService,
    private storage: StorageService,
    private enrollments: EnrollmentsClient,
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

  private toView(c: Certificate) {
    return {
      id: c.id,
      code: c.code,
      courseId: c.courseId,
      courseTitle: c.courseTitle,
      completedAt: c.completedAt,
      issuedAt: c.issuedAt,
      hasFile: !!c.fileKey,
    };
  }

  /** Crea el registro con un código único. Si la inscripción ya tenía uno (carrera), lo devuelve. */
  private async createRecord(data: IssueData): Promise<Certificate> {
    for (let i = 0; i < 5; i++) {
      const code = CertificatePolicy.generateCode();
      try {
        return await this.certs.save(this.certs.create({ ...data, code, fileKey: null }));
      } catch (e) {
        const pgCode = (e as any)?.code ?? (e as any)?.driverError?.code;
        if (pgCode !== '23505') throw e; // solo reintentamos violaciones de unicidad
        const existing = await this.certs.findOne({ where: { enrollmentId: data.enrollmentId } });
        if (existing) return existing;
        // si no, fue colisión de código: se genera otro
      }
    }
    throw new Error('No se pudo generar un código único');
  }

  /** Garantiza que el PDF exista en disco; si falta, lo regenera con el mismo código. */
  private async ensureFile(cert: Certificate): Promise<Certificate> {
    if (cert.fileKey && (await this.storage.exists(cert.fileKey))) return cert;

    const buffer = await this.pdf.render({
      code: cert.code,
      userName: cert.userName,
      courseTitle: cert.courseTitle,
      completedAt: cert.completedAt,
      issuedAt: cert.issuedAt ?? new Date(),
    });
    const key = `${cert.code}.pdf`;
    await this.storage.save(key, buffer);
    cert.fileKey = key;
    return this.certs.save(cert);
  }

  /** Idempotente: la usan el consumidor del evento y el endpoint claim. */
  async issue(data: IssueData): Promise<Certificate> {
    let cert = await this.certs.findOne({ where: { enrollmentId: data.enrollmentId } });
    const isNew = !cert;
    if (!cert) cert = await this.createRecord(data);
    cert = await this.ensureFile(cert);

    if (isNew) {
      await this.emit('certificado.emitido', {
        certificateId: cert.id,
        code: cert.code,
        userId: cert.userId,
        courseId: cert.courseId,
        occurredAt: new Date().toISOString(),
      });
      this.log.log(`Certificado ${cert.code} emitido para el usuario ${cert.userId}`);
    }
    return cert;
  }

  // ───────── evento ─────────
  async onCourseCompleted(payload: CourseCompletedEvent) {
    await this.issue({
      enrollmentId: payload.enrollmentId,
      userId: payload.userId,
      userName: payload.userName,
      courseId: payload.courseId,
      courseTitle: payload.courseTitle,
      completedAt: new Date(payload.completedAt),
    });
  }

  // ───────── alumno ─────────
  /** Reclama el certificado: sirve si el evento se perdió o si falta el PDF. */
  async claim(user: AuthUser, courseId: string, authHeader?: string) {
    const mine = await this.certs.findOne({ where: { userId: user.userId, courseId } });
    if (mine) return this.toView(await this.ensureFile(mine));

    const progress = await this.enrollments.getProgress(courseId, authHeader);
    if (!progress.completed) {
      throw new BadRequestException('Aún no completas este curso');
    }
    const cert = await this.issue({
      enrollmentId: progress.enrollmentId,
      userId: user.userId,
      userName: user.name,
      courseId,
      courseTitle: progress.courseTitle,
      completedAt: progress.completedAt ? new Date(progress.completedAt) : new Date(),
    });
    return this.toView(cert);
  }

  async mine(user: AuthUser) {
    const list = await this.certs.find({
      where: { userId: user.userId },
      order: { issuedAt: 'DESC' },
    });
    return list.map((c) => this.toView(c));
  }

  /** Devuelve la ruta del PDF si el usuario es el dueño (o admin). */
  async getFileForDownload(user: AuthUser, id: string) {
    const cert = await this.certs.findOne({ where: { id } });
    if (!cert) throw new NotFoundException('Certificado no encontrado');
    if (user.role !== 'admin' && cert.userId !== user.userId) {
      throw new ForbiddenException('Este certificado no es tuyo');
    }
    const ready = await this.ensureFile(cert);
    return { path: this.storage.path(ready.fileKey as string), filename: `certificado-${ready.code}.pdf` };
  }

  // ───────── público ─────────
  /** Verificación pública: solo datos no sensibles. */
  async verify(rawCode: string) {
    const code = CertificatePolicy.normalize(rawCode);
    if (!CertificatePolicy.isValidFormat(code)) {
      throw new NotFoundException('Certificado no encontrado');
    }
    const cert = await this.certs.findOne({ where: { code } });
    if (!cert) throw new NotFoundException('Certificado no encontrado');
    return {
      valid: true,
      code: cert.code,
      userName: cert.userName,
      courseTitle: cert.courseTitle,
      completedAt: cert.completedAt,
      issuedAt: cert.issuedAt,
    };
  }
}