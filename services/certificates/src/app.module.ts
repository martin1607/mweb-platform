import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CertificatesModule } from './certificates/certificates.module';
import { Certificate } from './certificates/entities';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRoot({
      type: 'postgres',
      url: process.env.DB_URL,
      entities: [Certificate],
      synchronize: true, // solo desarrollo; en producción usar migraciones
    }),
    CertificatesModule,
  ],
})
export class AppModule {}