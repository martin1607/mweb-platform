import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtStrategy } from '../auth/jwt.strategy';
import { RolesGuard } from '../auth/roles';
import { CatalogController } from './catalog.controller';
import { CatalogService } from './catalog.service';
import { Course, CourseModule, Lesson } from './entities';
import { StorageService } from './storage.service';

@Module({
  imports: [TypeOrmModule.forFeature([Course, CourseModule, Lesson]), PassportModule],
  controllers: [CatalogController],
  providers: [CatalogService, StorageService, JwtStrategy, RolesGuard],
})
export class CatalogModule {}