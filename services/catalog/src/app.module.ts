import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CatalogModule } from './catalog/catalog.module';
import { Course, CourseModule, Lesson } from './catalog/entities';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRoot({
      type: 'postgres',
      url: process.env.DB_URL,
      entities: [Course, CourseModule, Lesson],
      synchronize: true, // solo desarrollo; en producción usar migraciones
    }),
    CatalogModule,
  ],
})
export class AppModule {}