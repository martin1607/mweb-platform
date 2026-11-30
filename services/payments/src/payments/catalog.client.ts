import {
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';

export interface CatalogCourse {
  id: string;
  title: string;
  price: number;
  instructorId: string;
  lessonIds: string[];
}

@Injectable()
export class CatalogClient {
  /** Usa el endpoint público: solo devuelve cursos publicados (404 si no). */
  async getCourse(courseId: string): Promise<CatalogCourse> {
    const base = process.env.CATALOG_URL ?? 'http://localhost:3002/api/catalog';
    let res: Response;
    try {
      res = await fetch(`${base}/courses/${courseId}`);
    } catch {
      throw new ServiceUnavailableException('El servicio de catálogo no está disponible');
    }
    if (res.status === 404) throw new NotFoundException('Curso no encontrado o no publicado');
    if (!res.ok) throw new ServiceUnavailableException('El servicio de catálogo no está disponible');

    const body: any = await res.json();
    const lessonIds: string[] = (body.modules ?? []).flatMap((m: any) =>
      (m.lessons ?? []).map((l: any) => l.id),
    );
    return {
      id: body.id,
      title: body.title,
      price: body.price,
      instructorId: body.instructorId,
      lessonIds,
    };
  }
}