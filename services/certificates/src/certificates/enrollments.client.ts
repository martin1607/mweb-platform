import {
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';

export interface ProgressInfo {
  enrollmentId: string;
  courseTitle: string;
  completed: boolean;
  completedAt: string | null;
}

@Injectable()
export class EnrollmentsClient {
  async getProgress(courseId: string, authHeader?: string): Promise<ProgressInfo> {
    const base = process.env.ENROLLMENTS_URL ?? 'http://localhost:3003/api/enrollments';
    let res: Response;
    try {
      res = await fetch(`${base}/courses/${courseId}/progress`, {
        headers: authHeader ? { Authorization: authHeader } : {},
      });
    } catch {
      throw new ServiceUnavailableException('El servicio de inscripciones no está disponible');
    }
    if (res.status === 404) throw new NotFoundException('No estás inscrito en este curso');
    if (res.status === 401) throw new UnauthorizedException();
    if (!res.ok) throw new ServiceUnavailableException('El servicio de inscripciones no está disponible');

    const body: any = await res.json();
    return {
      enrollmentId: body.enrollmentId,
      courseTitle: body.courseTitle,
      completed: body.completed === true,
      completedAt: body.completedAt ?? null,
    };
  }
}