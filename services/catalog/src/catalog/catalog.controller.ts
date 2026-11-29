import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { randomUUID } from 'crypto';
import { existsSync } from 'fs';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { JwtAuthGuard, OptionalJwtGuard, Staff } from '../auth/roles';
import { CatalogService } from './catalog.service';
import {
  CreateCourseDto,
  CreateLessonDto,
  CreateModuleDto,
  UpdateCourseDto,
  UpdateLessonDto,
  UpdateModuleDto,
} from './dto';
import { StorageService, VIDEO_DIR } from './storage.service';

@Controller()
export class CatalogController {
  constructor(
    private catalog: CatalogService,
    private storage: StorageService,
  ) {}

  // ───── cursos ─────
  @Get('courses')
  list(@Query('q') q?: string) {
    return this.catalog.listPublished(q);
  }

  @Staff()
  @Get('my/courses')
  mine(@Req() req: any) {
    return this.catalog.listMine(req.user);
  }

  @UseGuards(OptionalJwtGuard)
  @Get('courses/:id')
  one(@Param('id', ParseUUIDPipe) id: string, @Req() req: any) {
    return this.catalog.getOne(id, req.user);
  }

  @Staff()
  @Post('courses')
  create(@Body() dto: CreateCourseDto, @Req() req: any) {
    return this.catalog.createCourse(dto, req.user);
  }

  @Staff()
  @Patch('courses/:id')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateCourseDto, @Req() req: any) {
    return this.catalog.updateCourse(id, dto, req.user);
  }

  @Staff()
  @Delete('courses/:id')
  remove(@Param('id', ParseUUIDPipe) id: string, @Req() req: any) {
    return this.catalog.deleteCourse(id, req.user);
  }

  // ───── módulos ─────
  @Staff()
  @Post('courses/:courseId/modules')
  addModule(
    @Param('courseId', ParseUUIDPipe) courseId: string,
    @Body() dto: CreateModuleDto,
    @Req() req: any,
  ) {
    return this.catalog.addModule(courseId, dto, req.user);
  }

  @Staff()
  @Patch('modules/:id')
  updateModule(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateModuleDto, @Req() req: any) {
    return this.catalog.updateModule(id, dto, req.user);
  }

  @Staff()
  @Delete('modules/:id')
  removeModule(@Param('id', ParseUUIDPipe) id: string, @Req() req: any) {
    return this.catalog.deleteModule(id, req.user);
  }

  // ───── lecciones ─────
  @Staff()
  @Post('modules/:moduleId/lessons')
  addLesson(
    @Param('moduleId', ParseUUIDPipe) moduleId: string,
    @Body() dto: CreateLessonDto,
    @Req() req: any,
  ) {
    return this.catalog.addLesson(moduleId, dto, req.user);
  }

  @UseGuards(JwtAuthGuard)
  @Get('lessons/:id')
  lesson(@Param('id', ParseUUIDPipe) id: string, @Req() req: any) {
    return this.catalog.getLesson(id, req.user);
  }

  @Staff()
  @Patch('lessons/:id')
  updateLesson(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateLessonDto, @Req() req: any) {
    return this.catalog.updateLesson(id, dto, req.user);
  }

  @Staff()
  @Delete('lessons/:id')
  removeLesson(@Param('id', ParseUUIDPipe) id: string, @Req() req: any) {
    return this.catalog.deleteLesson(id, req.user);
  }

  // ───── videos ─────
  @Staff()
  @Post('lessons/:id/video')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: VIDEO_DIR,
        filename: (_req, file, cb) => cb(null, randomUUID() + extname(file.originalname).toLowerCase()),
      }),
      limits: { fileSize: 500 * 1024 * 1024 }, // 500 MB
      fileFilter: (_req, file, cb) =>
        file.mimetype.startsWith('video/')
          ? cb(null, true)
          : cb(new BadRequestException('Solo se permiten archivos de video'), false),
    }),
  )
  uploadVideo(
    @Param('id', ParseUUIDPipe) id: string,
    @UploadedFile() file: Express.Multer.File,
    @Req() req: any,
  ) {
    if (!file) throw new BadRequestException('Falta el archivo (campo "file")');
    return this.catalog.attachVideo(id, file.filename, req.user);
  }

  /** Sirve el video con soporte de Range (adelantar/retroceder en el reproductor). */
  @Get('videos/:key')
  video(@Param('key') key: string, @Res() res: Response) {
    const file = this.storage.path(key);
    if (!existsSync(file)) throw new NotFoundException('Video no encontrado');
    res.sendFile(file);
  }
}