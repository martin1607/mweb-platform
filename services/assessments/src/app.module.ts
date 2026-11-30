import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AssessmentsModule } from './assessments/assessments.module';
import { Attempt, Quiz } from './assessments/entities';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRoot({
      type: 'postgres',
      url: process.env.DB_URL,
      entities: [Quiz, Attempt],
      synchronize: true, // solo desarrollo; en producción usar migraciones
    }),
    AssessmentsModule,
  ],
})
export class AppModule {}