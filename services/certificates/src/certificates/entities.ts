import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

@Entity('certificates')
export class Certificate {
  @PrimaryGeneratedColumn('uuid') id: string;

  /** Código público de verificación, ej. CERT-7K3M-9QX2-H4TD */
  @Index({ unique: true })
  @Column()
  code: string;

  /** Una inscripción, un certificado. */
  @Index({ unique: true })
  @Column('uuid')
  enrollmentId: string;

  @Index() @Column('uuid') userId: string;
  @Column() userName: string;

  @Index() @Column('uuid') courseId: string;
  @Column() courseTitle: string;

  @Column({ type: 'timestamptz' }) completedAt: Date;

  /** Nombre del PDF en disco. Null = pendiente de generar. */
  @Column({ type: 'varchar', nullable: true }) fileKey: string | null;

  @CreateDateColumn({ type: 'timestamptz' }) issuedAt: Date;
}