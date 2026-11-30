import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Enrollment, Progress } from './enrollments/entities';
import { EnrollmentsModule } from './enrollments/enrollments.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRoot({
      type: 'postgres',
      url: process.env.DB_URL,
      entities: [Enrollment, Progress],
      synchronize: true, // solo desarrollo; en producción usar migraciones
    }),
    EnrollmentsModule,
  ],
})
export class AppModule {}