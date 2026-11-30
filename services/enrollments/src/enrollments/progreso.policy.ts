/** Reglas de negocio del avance de un alumno en un curso. */
export class ProgresoPolicy {
  static belongsToCourse(lessonId: string, lessonIds: string[]): boolean {
    return lessonIds.includes(lessonId);
  }

  /**
   * Porcentaje entero (0-100), redondeado hacia abajo:
   * así 199 de 200 lecciones da 99, nunca 100.
   * Ignora ids que no pertenezcan al curso y duplicados.
   */
  static percent(completedIds: string[], lessonIds: string[]): number {
    if (lessonIds.length === 0) return 0;
    const valid = new Set(lessonIds);
    const done = new Set(completedIds.filter((id) => valid.has(id)));
    return Math.floor((done.size * 100) / lessonIds.length);
  }

  static isComplete(percent: number): boolean {
    return percent === 100;
  }
}