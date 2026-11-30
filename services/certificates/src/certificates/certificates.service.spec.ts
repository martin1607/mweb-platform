import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { EventBus } from '../events/event-bus.service';
import { CertificatesService } from './certificates.service';
import { EnrollmentsClient } from './enrollments.client';
import { Certificate } from './entities';
import { PdfService } from './pdf.service';
import { StorageService } from './storage.service';

describe('CertificatesService', () => {
  let service: CertificatesService;

  const certs = {
    findOne: jest.fn(),
    find: jest.fn(),
    create: jest.fn((x) => x),
    save: jest.fn(async (x) => ({ id: 'c1', issuedAt: new Date(), ...x })),
  };
  const pdf = { render: jest.fn(async () => Buffer.from('pdf')) };
  const storage = {
    save: jest.fn(),
    exists: jest.fn(),
    path: jest.fn((k: string) => `/tmp/${k}`),
  };
  const enrollments = { getProgress: jest.fn() };
  const bus = { publish: jest.fn() };

  const alumno = { userId: 'u1', email: 'luis@test.com', name: 'Luis', role: 'alumno' };
  const otro = { userId: 'u2', email: 'pedro@test.com', name: 'Pedro', role: 'alumno' };
  const admin = { userId: 'a1', email: 'admin@test.com', name: 'Admin', role: 'admin' };

  const event = {
    enrollmentId: 'e1',
    userId: 'u1',
    userName: 'Luis',
    courseId: 'c1',
    courseTitle: 'NestJS',
    completedAt: '2026-11-30T01:04:25.996Z',
  };

  const certRow = (extra: object = {}) => ({
    id: 'c1',
    code: 'CERT-AAAA-AAAA-AAAA',
    enrollmentId: 'e1',
    userId: 'u1',
    userName: 'Luis',
    courseId: 'c1',
    courseTitle: 'NestJS',
    completedAt: new Date('2026-11-30T01:04:25.996Z'),
    issuedAt: new Date('2026-11-30T01:05:00.000Z'),
    fileKey: 'CERT-AAAA-AAAA-AAAA.pdf',
    ...extra,
  });

  beforeEach(async () => {
    jest.clearAllMocks();
    const mod = await Test.createTestingModule({
      providers: [
        CertificatesService,
        { provide: getRepositoryToken(Certificate), useValue: certs },
        { provide: PdfService, useValue: pdf },
        { provide: StorageService, useValue: storage },
        { provide: EnrollmentsClient, useValue: enrollments },
        { provide: EventBus, useValue: bus },
      ],
    }).compile();
    service = mod.get(CertificatesService);
  });

  it('al completarse un curso crea el certificado, genera el PDF y publica certificado.emitido', async () => {
    certs.findOne.mockResolvedValue(null);
    storage.exists.mockResolvedValue(false);

    await service.onCourseCompleted(event);

    expect(certs.create).toHaveBeenCalledWith(
      expect.objectContaining({ enrollmentId: 'e1', userId: 'u1', userName: 'Luis', fileKey: null }),
    );
    expect(certs.create.mock.calls[0][0].code).toMatch(/^CERT-/);
    expect(pdf.render).toHaveBeenCalledWith(
      expect.objectContaining({ userName: 'Luis', courseTitle: 'NestJS' }),
    );
    expect(storage.save).toHaveBeenCalledTimes(1);
    expect(bus.publish).toHaveBeenCalledWith(
      'certificado.emitido',
      expect.objectContaining({ userId: 'u1', courseId: 'c1' }),
    );
  });

  it('un evento repetido no duplica ni regenera nada', async () => {
    certs.findOne.mockResolvedValue(certRow());
    storage.exists.mockResolvedValue(true);

    await service.onCourseCompleted(event);

    expect(certs.create).not.toHaveBeenCalled();
    expect(pdf.render).not.toHaveBeenCalled();
    expect(bus.publish).not.toHaveBeenCalled();
  });

  it('si el registro existe pero falta el PDF, lo regenera con el mismo código', async () => {
    certs.findOne.mockResolvedValue(certRow());
    storage.exists.mockResolvedValue(false);

    await service.onCourseCompleted(event);

    expect(certs.create).not.toHaveBeenCalled();
    expect(pdf.render).toHaveBeenCalledWith(expect.objectContaining({ code: 'CERT-AAAA-AAAA-AAAA' }));
    expect(storage.save).toHaveBeenCalledTimes(1);
    expect(bus.publish).not.toHaveBeenCalled();
  });

  it('la verificación pública devuelve solo datos no sensibles y acepta minúsculas', async () => {
    certs.findOne.mockResolvedValue(certRow());

    const res: any = await service.verify(' cert-aaaa-aaaa-aaaa ');

    expect(res.valid).toBe(true);
    expect(res.userName).toBe('Luis');
    expect(res.courseTitle).toBe('NestJS');
    expect(JSON.stringify(res)).not.toContain('u1');
    expect(res.userId).toBeUndefined();
    expect(certs.findOne).toHaveBeenCalledWith({ where: { code: 'CERT-AAAA-AAAA-AAAA' } });
  });

  it('un código con formato inválido da 404 sin consultar la base de datos', async () => {
    await expect(service.verify("x'; DROP TABLE")).rejects.toBeInstanceOf(NotFoundException);
    expect(certs.findOne).not.toHaveBeenCalled();
  });

  it('un código desconocido da 404', async () => {
    certs.findOne.mockResolvedValue(null);
    await expect(service.verify('CERT-BBBB-BBBB-BBBB')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('claim rechaza si el curso aún no está completado', async () => {
    certs.findOne.mockResolvedValue(null);
    enrollments.getProgress.mockResolvedValue({
      enrollmentId: 'e1',
      courseTitle: 'NestJS',
      completed: false,
      completedAt: null,
    });
    await expect(service.claim(alumno, 'c1', 'Bearer x')).rejects.toBeInstanceOf(BadRequestException);
    expect(certs.create).not.toHaveBeenCalled();
  });

  it('claim emite el certificado si el curso está completado (evento perdido)', async () => {
    certs.findOne.mockResolvedValue(null);
    storage.exists.mockResolvedValue(false);
    enrollments.getProgress.mockResolvedValue({
      enrollmentId: 'e1',
      courseTitle: 'NestJS',
      completed: true,
      completedAt: '2026-11-30T01:04:25.996Z',
    });

    const res = await service.claim(alumno, 'c1', 'Bearer x');

    expect(res.courseId).toBe('c1');
    expect(res.code).toMatch(/^CERT-/);
    expect(res.hasFile).toBe(true);
    expect(pdf.render).toHaveBeenCalledTimes(1);
  });

  it('claim con certificado existente no consulta a Inscripciones', async () => {
    certs.findOne.mockResolvedValue(certRow());
    storage.exists.mockResolvedValue(true);

    const res = await service.claim(alumno, 'c1', 'Bearer x');

    expect(res.code).toBe('CERT-AAAA-AAAA-AAAA');
    expect(enrollments.getProgress).not.toHaveBeenCalled();
  });

  it('otro usuario no puede descargar el certificado ajeno', async () => {
    certs.findOne.mockResolvedValue(certRow());
    await expect(service.getFileForDownload(otro, 'c1')).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('el dueño y un admin sí pueden descargar el PDF', async () => {
    certs.findOne.mockResolvedValue(certRow());
    storage.exists.mockResolvedValue(true);

    const mine = await service.getFileForDownload(alumno, 'c1');
    expect(mine.path).toBe('/tmp/CERT-AAAA-AAAA-AAAA.pdf');
    expect(mine.filename).toBe('certificado-CERT-AAAA-AAAA-AAAA.pdf');

    const asAdmin = await service.getFileForDownload(admin, 'c1');
    expect(asAdmin.path).toBe('/tmp/CERT-AAAA-AAAA-AAAA.pdf');
  });
});