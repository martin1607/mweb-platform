import { Injectable } from '@nestjs/common';
import { promises as fsp } from 'fs';
import { basename, join } from 'path';

/** Carpeta donde se guardan los videos (multer la crea si no existe). */
export const VIDEO_DIR = join(process.cwd(), 'uploads', 'videos');

/**
 * Todo el acceso a archivos pasa por aquí.
 * Para migrar a S3 solo habría que cambiar esta clase.
 */
@Injectable()
export class StorageService {
  path(key: string) {
    return join(VIDEO_DIR, basename(key)); // basename evita rutas tipo ../../
  }

  async remove(key?: string | null) {
    if (!key) return;
    await fsp.unlink(this.path(key)).catch(() => undefined);
  }
}