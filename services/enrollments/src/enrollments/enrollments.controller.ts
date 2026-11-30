import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard, Staff } from '../auth/roles';
import { EnrollDto } from './dto';
import { EnrollmentsService } from './enrollments.service';

@Controller()
export class EnrollmentsController {
  constructor(private service: EnrollmentsService) {}

  @UseGuards(JwtAuthGuard)
  @Post()
  enroll(@Body() dto: EnrollDto, @Req() req: any) {
    return this.service.enroll(req.user, dto.courseId);
  }

  @UseGuards(JwtAuthGuard)
  @Get('mine')
  mine(@Req() req: any) {
    return this.service.myCourses(req.user);
  }

  @UseGuards(JwtAuthGuard)
  @Get('courses/:courseId/progress')
  progress(@Param('courseId', ParseUUIDPipe) courseId: string, @Req() req: any) {
    return this.service.getMyProgress(req.user, courseId);
  }

  @UseGuards(JwtAuthGuard)
  @Post('courses/:courseId/lessons/:lessonId/complete')
  complete(
    @Param('courseId', ParseUUIDPipe) courseId: string,
    @Param('lessonId', ParseUUIDPipe) lessonId: string,
    @Req() req: any,
  ) {
    return this.service.completeLesson(req.user, courseId, lessonId);
  }

  @Staff()
  @Get('courses/:courseId/students')
  students(@Param('courseId', ParseUUIDPipe) courseId: string, @Req() req: any) {
    return this.service.studentsOfCourse(courseId, req.user);
  }
}