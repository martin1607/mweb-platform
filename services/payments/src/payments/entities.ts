import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

export type PaymentStatus = 'pendiente' | 'pagado' | 'cancelado';

@Entity('payments')
export class Payment {
  @PrimaryGeneratedColumn('uuid') id: string;

  @Index() @Column('uuid') userId: string;
  @Column() userName: string;
  @Column() userEmail: string;

  @Index() @Column('uuid') courseId: string;
  @Column() courseTitle: string;
  @Index() @Column('uuid') instructorId: string;

  @Column({
    type: 'numeric',
    precision: 10,
    scale: 2,
    transformer: { to: (v: number) => v, from: (v: string) => parseFloat(v) },
  })
  amount: number;

  @Column({ type: 'varchar', default: 'pendiente' }) status: PaymentStatus;

  @CreateDateColumn() createdAt: Date;
  @Column({ type: 'timestamptz', nullable: true }) paidAt: Date | null;
}