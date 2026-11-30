import { Injectable } from '@nestjs/common';
import PDFDocument from 'pdfkit';

export interface CertificateData {
  code: string;
  userName: string;
  courseTitle: string;
  completedAt: Date;
  issuedAt: Date;
}

@Injectable()
export class PdfService {
  /** Diseño: fondo oscuro, resplandores violeta/cian, tarjeta de cristal y código en monoespaciada. */
  render(d: CertificateData): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({
        size: 'A4',
        layout: 'landscape',
        margin: 0,
        info: { Title: `Certificado - ${d.courseTitle}`, Author: 'Plataforma de Cursos' },
      });
      const chunks: Buffer[] = [];
      doc.on('data', (c: Buffer) => chunks.push(c));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      const W = doc.page.width;
      const H = doc.page.height;

      // Fondo
      doc.rect(0, 0, W, H).fill('#0a0a12');

      // Resplandores (degradados radiales que se desvanecen)
      const glow = (x: number, y: number, r: number, color: string, opacity: number) => {
        const g = doc.radialGradient(x, y, 0, x, y, r);
        g.stop(0, color, opacity).stop(1, color, 0);
        doc.circle(x, y, r).fill(g);
      };
      glow(90, 70, 300, '#7c3aed', 0.55);
      glow(W - 60, H - 40, 320, '#06b6d4', 0.45);
      glow(W - 140, 60, 200, '#ec4899', 0.25);

      // Tarjeta de cristal
      doc.save();
      doc
        .lineWidth(1)
        .roundedRect(36, 36, W - 72, H - 72, 20)
        .fillOpacity(0.05)
        .strokeOpacity(0.18)
        .fillAndStroke('#ffffff', '#ffffff');
      doc.restore();

      // Encabezado
      doc
        .font('Helvetica')
        .fontSize(9)
        .fillColor('#6b7280')
        .text('PLATAFORMA DE CURSOS', 0, 88, { width: W, align: 'center', characterSpacing: 5 });
      doc
        .font('Helvetica-Bold')
        .fontSize(12)
        .fillColor('#22d3ee')
        .text('CERTIFICADO DE FINALIZACIÓN', 0, 118, { width: W, align: 'center', characterSpacing: 4 });

      // Nombre
      doc.font('Helvetica').fontSize(13).fillColor('#9ca3af').text('Se otorga a', 0, 165, { width: W, align: 'center' });
      const nameSize = d.userName.length > 34 ? 28 : d.userName.length > 24 ? 34 : 44;
      doc
        .font('Helvetica-Bold')
        .fontSize(nameSize)
        .fillColor('#ffffff')
        .text(d.userName, 80, 190, { width: W - 160, align: 'center' });

      // Línea de acento con degradado
      const line = doc.linearGradient(W / 2 - 50, 0, W / 2 + 50, 0);
      line.stop(0, '#7c3aed').stop(1, '#22d3ee');
      doc.rect(W / 2 - 50, 258, 100, 3).fill(line);

      // Curso
      doc
        .font('Helvetica')
        .fontSize(13)
        .fillColor('#9ca3af')
        .text('por completar con éxito el curso', 0, 282, { width: W, align: 'center' });
      const titleSize = d.courseTitle.length > 60 ? 18 : d.courseTitle.length > 40 ? 22 : 26;
      doc
        .font('Helvetica-Bold')
        .fontSize(titleSize)
        .fillColor('#ffffff')
        .text(d.courseTitle, 100, 312, { width: W - 200, align: 'center' });

      // Pie: fecha (izquierda) y código (derecha)
      const date = d.completedAt.toLocaleDateString('es-MX', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });
      doc
        .font('Helvetica')
        .fontSize(8)
        .fillColor('#6b7280')
        .text('FECHA DE FINALIZACIÓN', 90, 430, { width: 280, characterSpacing: 2 });
      doc.font('Helvetica-Bold').fontSize(14).fillColor('#ffffff').text(date, 90, 447, { width: 280 });

      doc
        .font('Helvetica')
        .fontSize(8)
        .fillColor('#6b7280')
        .text('CÓDIGO DE VERIFICACIÓN', W - 390, 430, { width: 300, align: 'right', characterSpacing: 2 });
      doc.font('Courier-Bold').fontSize(17).fillColor('#22d3ee').text(d.code, W - 390, 446, { width: 300, align: 'right' });

      // Enlace de verificación
      const base = process.env.VERIFY_BASE_URL ?? 'http://localhost:3006/api/certificates/verify';
      doc
        .font('Helvetica')
        .fontSize(9)
        .fillColor('#6b7280')
        .text(`Verifica la autenticidad de este certificado en ${base}/${d.code}`, 50, 520, {
          width: W - 100,
          align: 'center',
        });

      doc.end();
    });
  }
}