import { CertificatePolicy } from './certificate.policy';

describe('CertificatePolicy', () => {
  it('genera códigos con el formato CERT-XXXX-XXXX-XXXX', () => {
    expect(CertificatePolicy.generateCode()).toMatch(/^CERT-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
  });

  it('nunca usa caracteres ambiguos (0, O, 1, I, L)', () => {
    for (let i = 0; i < 300; i++) {
      const body = CertificatePolicy.generateCode().replace('CERT-', '').replace(/-/g, '');
      expect(body).not.toMatch(/[01OIL]/);
    }
  });

  it('es determinista cuando se inyecta el generador aleatorio', () => {
    expect(CertificatePolicy.generateCode(() => 0)).toBe('CERT-AAAA-AAAA-AAAA');
  });

  it('genera códigos distintos entre sí', () => {
    const codes = new Set(Array.from({ length: 500 }, () => CertificatePolicy.generateCode()));
    expect(codes.size).toBe(500);
  });

  it('normaliza espacios y minúsculas', () => {
    expect(CertificatePolicy.normalize('  cert-abcd-efgh-jkmn ')).toBe('CERT-ABCD-EFGH-JKMN');
  });

  it('valida el formato y rechaza lo que no lo cumple', () => {
    expect(CertificatePolicy.isValidFormat('CERT-ABCD-EFGH-JKMN')).toBe(true);
    expect(CertificatePolicy.isValidFormat('CERT-0000-AAAA-AAAA')).toBe(false); // el 0 no existe
    expect(CertificatePolicy.isValidFormat('CERT-ABC-DEFG-HJKM')).toBe(false);
    expect(CertificatePolicy.isValidFormat('cert-abcd-efgh-jkmn')).toBe(false); // sin normalizar
    expect(CertificatePolicy.isValidFormat("'; DROP TABLE certificates;--")).toBe(false);
  });
});