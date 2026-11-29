import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsRelations, Repository } from 'typeorm';
import type { AuthUser } from '../auth/roles';
import {
  CreateCourseDto,
  CreateLessonDto,
  CreateModuleDto,
  UpdateCourseDto,
  UpdateLessonDto,
  UpdateModuleDto,
} from './dto';
import { Course, CourseModule, Lesson } from './entities';
import { StorageService } from './storage.service';

@Injectable()
export class CatalogService {
  constructor(
    @InjectRepository(Course) private courses: Repository<Course>,
    @InjectRepository(CourseModule) private modules: Repository<CourseModule>,
    @InjectRepository(Lesson) private lessons: Repository<Lesson>,
    private storage: StorageService,
  ) {}

  // ───────── helpers ─────────
  private canEdit(course: Course, user?: AuthUser | null) {
    return !!user && (user.role === 'admin' || user.userId === course.instructorId);
  }

  private assertCanEdit(course: Course, user: AuthUser) {
    if (!this.canEdit(course, user)) {
      throw new ForbiddenException('No eres el dueño de este curso');
    }
  }

  private async findCourse(id: string, relations?: FindOptionsRelations<Course>) {
    const course = await this.courses.findOne({ where: { id }, relations });
    if (!course) throw new NotFoundException('Curso no encontrado');
    return course;
  }

  private async findModule(id: string) {
    const mod = await this.modules.findOne({ where: { id }, relations: { course: true } });
    if (!mod) throw new NotFoundException('Módulo no encontrado');
    return mod;
  }

  private async findLesson(id: string) {
    const lesson = await this.lessons.findOne({
      where: { id },
      relations: { module: { course: true } },
    });
    if (!lesson) throw new NotFoundException('Lección no encontrada');
    return lesson;
  }

  // ───────── cursos ─────────
  listPublished(q?: string) {
    const qb = this.courses
      .createQueryBuilder('c')
      .where('c.published = true')
      .orderBy('c.createdAt', 'DESC');
    if (q) qb.andWhere('(c.title ILIKE :q OR c.category ILIKE :q)', { q: `%${q}%` });
    return qb.getMany();
  }

  listMine(user: AuthUser) {
    return this.courses.find({
      where: user.role === 'admin' ? {} : { instructorId: user.userId },
      order: { createdAt: 'DESC' },
    });
  }

  async getOne(id: string, user?: AuthUser | null) {
    const course = await this.findCourse(id, { modules: { lessons: true } });
    const isStaff = this.canEdit(course, user);
    if (!course.published && !isStaff) throw new NotFoundException('Curso no encontrado');

    course.modules.sort((a, b) => a.position - b.position);
    for (const m of course.modules) {
      m.lessons.sort((a, b) => a.position - b.position);
      if (!isStaff) {
        // El público ve la estructura, no el contenido
        for (const l of m.lessons) {
          l.content = null;
          l.videoKey = null;
        }
      }
    }
    return course;
  }

  createCourse(dto: CreateCourseDto, user: AuthUser) {
    return this.courses.save(this.courses.create({ ...dto, instructorId: user.userId }));
  }

  async updateCourse(id: string, dto: UpdateCourseDto, user: AuthUser) {
    const course = await this.findCourse(id);
    this.assertCanEdit(course, user);

    // Regla de dominio: no se publica un curso vacío
    if (dto.published === true) {
      const total = await this.lessons.count({ where: { module: { courseId: id } } });
      if (total === 0) {
        throw new BadRequestException('No puedes publicar un curso sin lecciones');
      }
    }
    Object.assign(course, dto);
    return this.courses.save(course);
  }

  async deleteCourse(id: string, user: AuthUser) {
    const course = await this.findCourse(id, { modules: { lessons: true } });
    this.assertCanEdit(course, user);
    const keys = course.modules.flatMap((m) => m.lessons.map((l) => l.videoKey));
    await this.courses.delete(id); // el CASCADE borra módulos y lecciones
    await Promise.all(keys.map((k) => this.storage.remove(k)));
    return { ok: true };
  }

  // ───────── módulos ─────────
  async addModule(courseId: string, dto: CreateModuleDto, user: AuthUser) {
    const course = await this.findCourse(courseId);
    this.assertCanEdit(course, user);
    const max = await this.modules.maximum('position', { courseId });
    return this.modules.save(
      this.modules.create({ title: dto.title, courseId, position: (max ?? 0) + 1 }),
    );
  }

  async updateModule(id: string, dto: UpdateModuleDto, user: AuthUser) {
    const mod = await this.findModule(id);
    this.assertCanEdit(mod.course, user);
    Object.assign(mod, dto);
    return this.modules.save(mod);
  }

  async deleteModule(id: string, user: AuthUser) {
    const mod = await this.findModule(id);
    this.assertCanEdit(mod.course, user);
    const lessons = await this.lessons.find({ where: { moduleId: id } });
    await this.modules.delete(id);
    await Promise.all(lessons.map((l) => this.storage.remove(l.videoKey)));
    return { ok: true };
  }

  // ───────── lecciones ─────────
  async addLesson(moduleId: string, dto: CreateLessonDto, user: AuthUser) {
    const mod = await this.findModule(moduleId);
    this.assertCanEdit(mod.course, user);
    if (dto.type === 'text' && !dto.content) {
      throw new BadRequestException('Una lección de texto necesita contenido');
    }
    const max = await this.lessons.maximum('position', { moduleId });
    return this.lessons.save(
      this.lessons.create({
        title: dto.title,
        type: dto.type,
        content: dto.content ?? null,
        durationSeconds: dto.durationSeconds ?? 0,
        moduleId,
        position: (max ?? 0) + 1,
      }),
    );
  }

  /** Lección completa (con contenido). Requiere sesión; en la Fase 5 exigirá haber pagado. */
  async getLesson(id: string, user: AuthUser) {
    const lesson = await this.findLesson(id);
    const course = lesson.module.course;
    if (!course.published && !this.canEdit(course, user)) {
      throw new NotFoundException('Lección no encontrada');
    }
    return {
      id: lesson.id,
      title: lesson.title,
      type: lesson.type,
      content: lesson.content,
      videoKey: lesson.videoKey,
      durationSeconds: lesson.durationSeconds,
      quizId: lesson.quizId,
      courseId: course.id,
    };
  }

  async updateLesson(id: string, dto: UpdateLessonDto, user: AuthUser) {
    const lesson = await this.findLesson(id);
    this.assertCanEdit(lesson.module.course, user);
    Object.assign(lesson, dto);
    return this.lessons.save(lesson);
  }

  async deleteLesson(id: string, user: AuthUser) {
    const lesson = await this.findLesson(id);
    this.assertCanEdit(lesson.module.course, user);
    await this.lessons.delete(id);
    await this.storage.remove(lesson.videoKey);
    return { ok: true };
  }

  /** El archivo ya fue guardado en disco por multer; si algo falla, lo borramos. */
  async attachVideo(lessonId: string, filename: string, user: AuthUser) {
    try {
      const lesson = await this.findLesson(lessonId);
      this.assertCanEdit(lesson.module.course, user);
      if (lesson.type !== 'video') {
        throw new BadRequestException('La lección no es de tipo video');
      }
      const old = lesson.videoKey;
      lesson.videoKey = filename;
      const saved = await this.lessons.save(lesson);
      await this.storage.remove(old);
      return { id: saved.id, videoKey: saved.videoKey };
    } catch (e) {
      await this.storage.remove(filename);
      throw e;
    }
  }
}