import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtStrategy } from '../auth/jwt.strategy';
import { EventBus } from '../events/event-bus.service';
import { CertificatesConsumer } from './certificates.consumer';
import { CertificatesController } from './certificates.controller';
import { CertificatesService } from './certificates.service';
import { EnrollmentsClient } from './enrollments.client';
import { Certificate } from './entities';
import { PdfService } from './pdf.service';
import { StorageService } from './storage.service';

@Module({
  imports: [TypeOrmModule.forFeature([Certificate]), PassportModule],
  controllers: [CertificatesController],
  providers: [
    CertificatesService,
    CertificatesConsumer,
    PdfService,
    StorageService,
    EnrollmentsClient,
    EventBus,
    JwtStrategy,
  ],
})
export class CertificatesModule {}