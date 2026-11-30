import type { PaymentStatus } from './entities';

interface SaleRow {
  courseId: string;
  courseTitle: string;
  amount: number;
}

/** Reglas puras de pagos (sin base de datos ni Nest). */
export class PaymentPolicy {
  /** Pendiente se puede confirmar; pagado también (reintento idempotente). */
  static canConfirm(status: PaymentStatus): boolean {
    return status === 'pendiente' || status === 'pagado';
  }

  static canCancel(status: PaymentStatus): boolean {
    return status === 'pendiente';
  }

  /** Totales de ventas. Suma en centavos para evitar errores de decimales. */
  static summarize(sales: SaleRow[]) {
    const byCourse = new Map<string, { courseId: string; courseTitle: string; sales: number; cents: number }>();
    let totalCents = 0;

    for (const s of sales) {
      const cents = Math.round(s.amount * 100);
      totalCents += cents;
      const row = byCourse.get(s.courseId) ?? {
        courseId: s.courseId,
        courseTitle: s.courseTitle,
        sales: 0,
        cents: 0,
      };
      row.sales += 1;
      row.cents += cents;
      byCourse.set(s.courseId, row);
    }

    return {
      totalSales: sales.length,
      totalRevenue: totalCents / 100,
      byCourse: [...byCourse.values()].map((r) => ({
        courseId: r.courseId,
        courseTitle: r.courseTitle,
        sales: r.sales,
        revenue: r.cents / 100,
      })),
    };
  }
}