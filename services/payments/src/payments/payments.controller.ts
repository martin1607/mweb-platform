import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard, Staff } from '../auth/roles';
import { CreatePaymentDto } from './dto';
import { PaymentsService } from './payments.service';

@Controller()
export class PaymentsController {
  constructor(private service: PaymentsService) {}

  @UseGuards(JwtAuthGuard)
  @Post()
  create(@Body() dto: CreatePaymentDto, @Req() req: any) {
    return this.service.create(req.user, dto.courseId);
  }

  @UseGuards(JwtAuthGuard)
  @Get('mine')
  mine(@Req() req: any) {
    return this.service.mine(req.user);
  }

  @Staff()
  @Get('sales')
  sales(@Req() req: any) {
    return this.service.sales(req.user);
  }

  @UseGuards(JwtAuthGuard)
  @Post(':id/confirm')
  confirm(@Param('id', ParseUUIDPipe) id: string, @Req() req: any) {
    return this.service.confirm(req.user, id);
  }

  @UseGuards(JwtAuthGuard)
  @Post(':id/cancel')
  cancel(@Param('id', ParseUUIDPipe) id: string, @Req() req: any) {
    return this.service.cancel(req.user, id);
  }
}