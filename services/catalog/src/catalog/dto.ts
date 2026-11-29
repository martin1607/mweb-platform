import {
  IsBoolean,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Min,
  MinLength,
} from 'class-validator';

export class CreateCourseDto {
  @IsString() @MinLength(3) title: string;
  @IsString() @MinLength(10) description: string;
  @IsNumber() @Min(0) price: number;
  @IsOptional() @IsIn(['basico', 'intermedio', 'avanzado']) level?: 'basico' | 'intermedio' | 'avanzado';
  @IsOptional() @IsString() category?: string;
}

export class UpdateCourseDto {
  @IsOptional() @IsString() @MinLength(3) title?: string;
  @IsOptional() @IsString() @MinLength(10) description?: string;
  @IsOptional() @IsNumber() @Min(0) price?: number;
  @IsOptional() @IsIn(['basico', 'intermedio', 'avanzado']) level?: 'basico' | 'intermedio' | 'avanzado';
  @IsOptional() @IsString() category?: string;
  @IsOptional() @IsBoolean() published?: boolean;
}

export class CreateModuleDto {
  @IsString() @MinLength(2) title: string;
}

export class UpdateModuleDto {
  @IsOptional() @IsString() @MinLength(2) title?: string;
  @IsOptional() @IsInt() @Min(1) position?: number;
}

export class CreateLessonDto {
  @IsString() @MinLength(2) title: string;
  @IsIn(['video', 'text', 'quiz']) type: 'video' | 'text' | 'quiz';
  @IsOptional() @IsString() content?: string;
  @IsOptional() @IsInt() @Min(0) durationSeconds?: number;
}

export class UpdateLessonDto {
  @IsOptional() @IsString() @MinLength(2) title?: string;
  @IsOptional() @IsString() content?: string;
  @IsOptional() @IsInt() @Min(0) durationSeconds?: number;
  @IsOptional() @IsInt() @Min(1) position?: number;
  @IsOptional() @IsUUID() quizId?: string;
}