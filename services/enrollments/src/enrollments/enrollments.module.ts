import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtStrategy } from '../auth/jwt.strategy';
import { RolesGuard } from '../auth/roles';
import { EventBus } from '../events/event-bus.service';
import { CatalogClient } from './catalog.client';
import { EnrollmentsConsumer } from './enrollments.consumer';
import { EnrollmentsController } from './enrollments.controller';
import { EnrollmentsService } from './enrollments.service';
import { Enrollment, Progress } from './entities';

@Module({
  imports: [TypeOrmModule.forFeature([Enrollment, Progress]), PassportModule],
  controllers: [EnrollmentsController],
  providers: [
    EnrollmentsService,
    EnrollmentsConsumer,
    CatalogClient,
    EventBus,
    JwtStrategy,
    RolesGuard,
  ],
})
export class EnrollmentsModule {}