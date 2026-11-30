import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Post, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard, Staff } from '../auth/roles';
import { AssessmentsService } from './assessments.service';
import { CreateQuizDto, SubmitDto } from './dto';

@Controller()
export class AssessmentsController {
  constructor(private service: AssessmentsService) {}

  @Staff()
  @Post('quizzes')
  create(@Body() dto: CreateQuizDto, @Req() req: any) {
    return this.service.createQuiz(dto, req.user, req.headers.authorization);
  }

  @Staff()
  @Get('quizzes/:id/full')
  full(@Param('id', ParseUUIDPipe) id: string, @Req() req: any) {
    return this.service.getFull(id, req.user);
  }

  @Staff()
  @Delete('quizzes/:id')
  remove(@Param('id', ParseUUIDPipe) id: string, @Req() req: any) {
    return this.service.deleteQuiz(id, req.user);
  }

  @UseGuards(JwtAuthGuard)
  @Get('quizzes/:id')
  one(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.getPublic(id);
  }

  @UseGuards(JwtAuthGuard)
  @Get('courses/:courseId/quizzes')
  byCourse(@Param('courseId', ParseUUIDPipe) courseId: string) {
    return this.service.listByCourse(courseId);
  }

  @UseGuards(JwtAuthGuard)
  @Post('quizzes/:id/attempts')
  submit(@Param('id', ParseUUIDPipe) id: string, @Body() dto: SubmitDto, @Req() req: any) {
    return this.service.submit(req.user, id, dto.answers);
  }

  @UseGuards(JwtAuthGuard)
  @Get('quizzes/:id/attempts/mine')
  mine(@Param('id', ParseUUIDPipe) id: string, @Req() req: any) {
    return this.service.myAttempts(req.user, id);
  }
}