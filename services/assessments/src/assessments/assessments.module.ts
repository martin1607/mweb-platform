import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtStrategy } from '../auth/jwt.strategy';
import { RolesGuard } from '../auth/roles';
import { EventBus } from '../events/event-bus.service';
import { AssessmentsController } from './assessments.controller';
import { AssessmentsService } from './assessments.service';
import { CatalogClient } from './catalog.client';
import { Attempt, Quiz } from './entities';

@Module({
  imports: [TypeOrmModule.forFeature([Quiz, Attempt]), PassportModule],
  controllers: [AssessmentsController],
  providers: [AssessmentsService, CatalogClient, EventBus, JwtStrategy, RolesGuard],
})
export class AssessmentsModule {}