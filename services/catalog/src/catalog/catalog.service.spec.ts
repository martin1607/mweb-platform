import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { CatalogService } from './catalog.service';
import { Course, CourseModule, Lesson } from './entities';
import { StorageService } from './storage.service';

describe('CatalogService', () => {
  let service: CatalogService;

  const courses = {
    findOne: jest.fn(),
    save: jest.fn(async (x) => x),
    create: jest.fn((x) => x),
  };
  const modules = { findOne: jest.fn(), save: jest.fn(), create: jest.fn(), maximum: jest.fn(), delete: jest.fn() };
  const lessons = { count: jest.fn(), findOne: jest.fn(), save: jest.fn(), create: jest.fn(), maximum: jest.fn(), find: jest.fn() };
  const storage = { remove: jest.fn(), path: jest.fn() };

  const owner = { userId: 'i1', email: 'ana@test.com', role: 'instructor' };
  const other = { userId: 'i2', email: 'bruno@test.com', role: 'instructor' };
  const admin = { userId: 'a1', email: 'admin@test.com', role: 'admin' };

  beforeEach(async () => {
    jest.clearAllMocks();
    const mod = await Test.createTestingModule({
      providers: [
        CatalogService,
        { provide: getRepositoryToken(Course), useValue: courses },
        { provide: getRepositoryToken(CourseModule), useValue: modules },
        { provide: getRepositoryToken(Lesson), useValue: lessons },
        { provide: StorageService, useValue: storage },
      ],
    }).compile();
    service = mod.get(CatalogService);
  });

  it('no permite publicar un curso sin lecciones', async () => {
    courses.findOne.mockResolvedValue({ id: 'c1', instructorId: 'i1', published: false });
    lessons.count.mockResolvedValue(0);
    await expect(service.updateCourse('c1', { published: true }, owner)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('permite publicar un curso con lecciones', async () => {
    courses.findOne.mockResolvedValue({ id: 'c1', instructorId: 'i1', published: false });
    lessons.count.mockResolvedValue(3);
    const res = await service.updateCourse('c1', { published: true }, owner);
    expect(res.published).toBe(true);
  });

  it('un instructor no puede editar el curso de otro', async () => {
    courses.findOne.mockResolvedValue({ id: 'c1', instructorId: 'i1' });
    await expect(service.updateCourse('c1', { title: 'Robado' }, other)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it('un admin sí puede editar cualquier curso', async () => {
    courses.findOne.mockResolvedValue({ id: 'c1', instructorId: 'i1', title: 'Viejo' });
    const res = await service.updateCourse('c1', { title: 'Nuevo titulo' }, admin);
    expect(res.title).toBe('Nuevo titulo');
  });

  it('el público no ve content ni videoKey de las lecciones', async () => {
    courses.findOne.mockResolvedValue({
      id: 'c1',
      instructorId: 'i1',
      published: true,
      modules: [
        { position: 1, lessons: [{ position: 1, content: 'secreto', videoKey: 'x.mp4' }] },
      ],
    });
    const res = await service.getOne('c1', null);
    expect(res.modules[0].lessons[0].content).toBeNull();
    expect(res.modules[0].lessons[0].videoKey).toBeNull();
  });

  it('borra el archivo subido si quien sube no es el dueño', async () => {
    lessons.findOne.mockResolvedValue({
      id: 'l1',
      type: 'video',
      module: { course: { instructorId: 'i1' } },
    });
    await expect(service.attachVideo('l1', 'abc.mp4', other)).rejects.toBeInstanceOf(ForbiddenException);
    expect(storage.remove).toHaveBeenCalledWith('abc.mp4');
  });
});