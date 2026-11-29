import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';

export type CourseLevel = 'basico' | 'intermedio' | 'avanzado';
export type LessonType = 'video' | 'text' | 'quiz';

@Entity('courses')
export class Course {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column() title: string;
  @Column('text') description: string;

  @Column({
    type: 'numeric',
    precision: 10,
    scale: 2,
    default: 0,
    transformer: { to: (v: number) => v, from: (v: string) => parseFloat(v) },
  })
  price: number;

  @Column({ type: 'varchar', default: 'basico' }) level: CourseLevel;
  @Column({ type: 'varchar', nullable: true }) category: string | null;
  @Column({ default: false }) published: boolean;

  @Index()
  @Column('uuid')
  instructorId: string;

  @CreateDateColumn() createdAt: Date;

  @OneToMany(() => CourseModule, (m) => m.course)
  modules: CourseModule[];
}

@Entity('modules')
export class CourseModule {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column() title: string;
  @Column({ type: 'int', default: 0 }) position: number;

  @Column('uuid') courseId: string;
  @ManyToOne(() => Course, (c) => c.modules, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'courseId' })
  course: Course;

  @OneToMany(() => Lesson, (l) => l.module)
  lessons: Lesson[];
}

@Entity('lessons')
export class Lesson {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column() title: string;
  @Column({ type: 'varchar' }) type: LessonType;
  @Column({ type: 'int', default: 0 }) position: number;
  @Column({ type: 'text', nullable: true }) content: string | null;
  @Column({ type: 'varchar', nullable: true }) videoKey: string | null;
  @Column({ type: 'int', default: 0 }) durationSeconds: number;
  @Column({ type: 'uuid', nullable: true }) quizId: string | null; // se enlaza en la Fase 4

  @Column('uuid') moduleId: string;
  @ManyToOne(() => CourseModule, (m) => m.lessons, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'moduleId' })
  module: CourseModule;
}