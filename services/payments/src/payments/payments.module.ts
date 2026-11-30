import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtStrategy } from '../auth/jwt.strategy';
import { RolesGuard } from '../auth/roles';
import { EventBus } from '../events/event-bus.service';
import { CatalogClient } from './catalog.client';
import { Payment } from './entities';
import { PaymentsController } from './payments.controller';
import { PaymentsService } from './payments.service';

@Module({
  imports: [TypeOrmModule.forFeature([Payment]), PassportModule],
  controllers: [PaymentsController],
  providers: [PaymentsService, CatalogClient, EventBus, JwtStrategy, RolesGuard],
})
export class PaymentsModule {}