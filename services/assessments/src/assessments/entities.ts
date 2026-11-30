import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

export interface QuestionData {
  id: string;
  text: string;
  options: { id: string; text: string }[];
  correctOptionId: string;
}

export interface AnswerData {
  questionId: string;
  optionId: string;
}

@Entity('quizzes')
export class Quiz {
  @PrimaryGeneratedColumn('uuid') id: string;

  @Index() @Column('uuid') courseId: string;
  @Column({ type: 'uuid', nullable: true }) lessonId: string | null;
  @Column('uuid') instructorId: string;

  @Column() title: string;
  @Column({ type: 'int', default: 70 }) passingScore: number;
  @Column({ type: 'int', nullable: true }) maxAttempts: number | null;

  @Column('jsonb') questions: QuestionData[];

  @CreateDateColumn() createdAt: Date;
}

@Entity('attempts')
@Index(['quizId', 'userId'])
export class Attempt {
  @PrimaryGeneratedColumn('uuid') id: string;

  @Column('uuid') quizId: string;
  @Column('uuid') userId: string;

  @Column('jsonb') answers: AnswerData[];
  @Column({ type: 'int' }) score: number;
  @Column({ type: 'int' }) correct: number;
  @Column({ type: 'int' }) total: number;
  @Column() passed: boolean;

  @CreateDateColumn() createdAt: Date;
}