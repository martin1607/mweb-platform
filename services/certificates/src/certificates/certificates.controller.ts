import { Controller, Get, Param, ParseUUIDPipe, Post, Req, Res, UseGuards } from '@nestjs/common';
import type { Response } from 'express';
import { JwtAuthGuard } from '../auth/roles';
import { CertificatesService } from './certificates.service';

@Controller()
export class CertificatesController {
  constructor(private service: CertificatesService) {}

  /** Pública: no requiere sesión. */
  @Get('verify/:code')
  verify(@Param('code') code: string) {
    return this.service.verify(code);
  }

  @UseGuards(JwtAuthGuard)
  @Get('mine')
  mine(@Req() req: any) {
    return this.service.mine(req.user);
  }

  @UseGuards(JwtAuthGuard)
  @Post('claim/:courseId')
  claim(@Param('courseId', ParseUUIDPipe) courseId: string, @Req() req: any) {
    return this.service.claim(req.user, courseId, req.headers.authorization);
  }

  @UseGuards(JwtAuthGuard)
  @Get(':id/pdf')
  async pdf(@Param('id', ParseUUIDPipe) id: string, @Req() req: any, @Res() res: Response) {
    const file = await this.service.getFileForDownload(req.user, id);
    res.download(file.path, file.filename);
  }
}