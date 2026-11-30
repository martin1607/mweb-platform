import { Injectable } from '@nestjs/common';
import { promises as fsp } from 'fs';
import { basename, join } from 'path';

export const CERT_DIR = join(process.cwd(), 'uploads', 'certificates');

/** Todo el acceso a archivos pasa por aquí (para migrar a S3 solo se cambia esta clase). */
@Injectable()
export class StorageService {
  path(key: string) {
    return join(CERT_DIR, basename(key)); // basename evita rutas tipo ../../
  }

  async save(key: string, data: Buffer) {
    await fsp.mkdir(CERT_DIR, { recursive: true });
    await fsp.writeFile(this.path(key), data);
  }

  async exists(key: string) {
    try {
      await fsp.access(this.path(key));
      return true;
    } catch {
      return false;
    }
  }
}