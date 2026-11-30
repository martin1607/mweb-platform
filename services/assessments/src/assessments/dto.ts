import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';

export class OptionDto {
  @IsString() @MinLength(1) text: string;
}

export class QuestionDto {
  @IsString() @MinLength(3) text: string;

  @IsArray()
  @ArrayMinSize(2)
  @ArrayMaxSize(6)
  @ValidateNested({ each: true })
  @Type(() => OptionDto)
  options: OptionDto[];

  /** Posición (empezando en 0) de la opción correcta. */
  @IsInt() @Min(0) correctIndex: number;
}

export class CreateQuizDto {
  @IsUUID() courseId: string;
  @IsOptional() @IsUUID() lessonId?: string;
  @IsString() @MinLength(3) title: string;
  @IsOptional() @IsInt() @Min(1) @Max(100) passingScore?: number;
  @IsOptional() @IsInt() @Min(1) maxAttempts?: number;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => QuestionDto)
  questions: QuestionDto[];
}

export class AnswerDto {
  @IsUUID() questionId: string;
  @IsUUID() optionId: string;
}

export class SubmitDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AnswerDto)
  answers: AnswerDto[];
}