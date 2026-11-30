import { ProgresoPolicy } from './progreso.policy';

describe('ProgresoPolicy', () => {
  const lessons = ['l1', 'l2', 'l3', 'l4'];

  it('calcula el porcentaje', () => {
    expect(ProgresoPolicy.percent([], lessons)).toBe(0);
    expect(ProgresoPolicy.percent(['l1'], lessons)).toBe(25);
    expect(ProgresoPolicy.percent(['l1', 'l2', 'l3', 'l4'], lessons)).toBe(100);
  });

  it('redondea hacia abajo: nunca llega a 100 sin completar todo', () => {
    const many = Array.from({ length: 200 }, (_, i) => `l${i}`);
    expect(ProgresoPolicy.percent(many.slice(0, 199), many)).toBe(99);
  });

  it('ignora duplicados e ids ajenos al curso', () => {
    expect(ProgresoPolicy.percent(['l1', 'l1', 'otra'], lessons)).toBe(25);
  });

  it('un curso sin lecciones da 0 y no se considera completo', () => {
    expect(ProgresoPolicy.percent([], [])).toBe(0);
    expect(ProgresoPolicy.isComplete(0)).toBe(false);
    expect(ProgresoPolicy.isComplete(100)).toBe(true);
  });
});