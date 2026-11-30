import {
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';

export interface CatalogCourse {
  id: string;
  title: string;
  instructorId: string;
}

@Injectable()
export class CatalogClient {
  async getCourse(courseId: string, authHeader?: string): Promise<CatalogCourse> {
    const base = process.env.CATALOG_URL ?? 'http://localhost:3002/api/catalog';
    let res: Response;
    try {
      res = await fetch(`${base}/courses/${courseId}`, {
        headers: authHeader ? { Authorization: authHeader } : {},
      });
    } catch {
      throw new ServiceUnavailableException('El servicio de catálogo no está disponible');
    }
    if (res.status === 404) throw new NotFoundException('Curso no encontrado');
    if (!res.ok) throw new ServiceUnavailableException('El servicio de catálogo no está disponible');

    const body: any = await res.json();
    return { id: body.id, title: body.title, instructorId: body.instructorId };
  }
}