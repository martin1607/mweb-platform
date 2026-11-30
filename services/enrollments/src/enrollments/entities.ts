import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';

@Entity('enrollments')
@Unique(['userId', 'courseId'])
export class Enrollment {
  @PrimaryGeneratedColumn('uuid') id: string;

  @Index() @Column('uuid') userId: string;
  @Column() userName: string;
  @Column() userEmail: string;

  @Index() @Column('uuid') courseId: string;
  @Column() courseTitle: string;
  @Column('uuid') instructorId: string;

  /** Copia de los ids de lecciones del curso al momento de inscribirse. */
  @Column('jsonb') lessonIds: string[];

  @CreateDateColumn() createdAt: Date;
}

@Entity('progress')
export class Progress {
  @PrimaryGeneratedColumn('uuid') id: string;

  @Index({ unique: true })
  @Column('uuid')
  enrollmentId: string;

  @Column('jsonb') completedLessonIds: string[];
  @Column({ type: 'int', default: 0 }) percent: number;
  @Column({ type: 'timestamptz', nullable: true }) completedAt: Date | null;

  @UpdateDateColumn() updatedAt: Date;
}