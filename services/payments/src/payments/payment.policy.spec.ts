import { PaymentPolicy } from './payment.policy';

describe('PaymentPolicy', () => {
  it('se puede confirmar un pago pendiente o pagado, pero no uno cancelado', () => {
    expect(PaymentPolicy.canConfirm('pendiente')).toBe(true);
    expect(PaymentPolicy.canConfirm('pagado')).toBe(true);
    expect(PaymentPolicy.canConfirm('cancelado')).toBe(false);
  });

  it('solo se cancela un pago pendiente', () => {
    expect(PaymentPolicy.canCancel('pendiente')).toBe(true);
    expect(PaymentPolicy.canCancel('pagado')).toBe(false);
    expect(PaymentPolicy.canCancel('cancelado')).toBe(false);
  });

  it('resume ventas por curso sin errores de decimales', () => {
    const r = PaymentPolicy.summarize([
      { courseId: 'c1', courseTitle: 'A', amount: 0.1 },
      { courseId: 'c1', courseTitle: 'A', amount: 0.2 },
      { courseId: 'c2', courseTitle: 'B', amount: 49.99 },
    ]);
    expect(r.totalSales).toBe(3);
    expect(r.totalRevenue).toBe(50.29);
    expect(r.byCourse.find((c) => c.courseId === 'c1')).toEqual({
      courseId: 'c1',
      courseTitle: 'A',
      sales: 2,
      revenue: 0.3,
    });
  });

  it('sin ventas todo es cero', () => {
    expect(PaymentPolicy.summarize([])).toEqual({ totalSales: 0, totalRevenue: 0, byCourse: [] });
  });
});