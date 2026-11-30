import { randomInt } from 'crypto';

/** Sin I, L, O, 0 ni 1 para que el código no se confunda al leerlo o escribirlo. */
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const FORMAT = /^CERT-[A-HJKMNP-Z2-9]{4}-[A-HJKMNP-Z2-9]{4}-[A-HJKMNP-Z2-9]{4}$/;

/** Reglas puras de los códigos de certificado (sin base de datos ni Nest). */
export class CertificatePolicy {
  /** `random(max)` devuelve un entero en [0, max). Se puede inyectar para probar. */
  static generateCode(random: (max: number) => number = (m) => randomInt(m)): string {
    const group = () =>
      Array.from({ length: 4 }, () => ALPHABET[random(ALPHABET.length)]).join('');
    return `CERT-${group()}-${group()}-${group()}`;
  }

  static normalize(input: string): string {
    return (input ?? '').trim().toUpperCase();
  }

  static isValidFormat(code: string): boolean {
    return FORMAT.test(code);
  }
}