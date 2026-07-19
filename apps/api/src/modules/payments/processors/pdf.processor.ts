import { Process, Processor } from '@nestjs/bull';
import { Job } from 'bull';
import * as PDFDocument from 'pdfkit';
import * as fs from 'fs';
import * as path from 'path';
import { PrismaService } from '../../../prisma/prisma.service';

@Processor('pdf')
export class PdfProcessor {
  constructor(private prisma: PrismaService) {}

  @Process('generate-receipt')
  async handleGenerateReceipt(job: Job) {
    const { paymentId, studentName, planName, baseAmount, discount, finalAmount, methods } = job.data;

    const doc = new PDFDocument({ size: 'A4', margin: 50 });
    const fileName = `receipt-${paymentId}.pdf`;
    const filePath = path.join(process.cwd(), 'uploads', 'receipts', fileName);
    
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    const stream = fs.createWriteStream(filePath);
    doc.pipe(stream);

    // Header
    doc.fontSize(24).fillColor('#6236FF').text('ACADEMIA DE NATACIÓN', 50, 50);
    doc.fontSize(12).fillColor('#7E7E7E').text('Recibo de Pago', 50, 80);
    doc.moveTo(50, 100).lineTo(550, 100).stroke('#DBCFFF');

    // Body
    doc.fontSize(14).fillColor('#000').text(`Alumno: ${studentName}`, 50, 120);
    doc.text(`Plan: ${planName}`, 50, 145);
    doc.text(`Fecha: ${new Date().toLocaleDateString()}`, 50, 170);

    doc.moveTo(50, 200).lineTo(550, 200).stroke('#F8F9FD');

    // Table
    doc.fontSize(12).fillColor('#7E7E7E').text('Concepto', 50, 220);
    doc.text('Monto', 450, 220, { align: 'right' });

    doc.fillColor('#000').fontSize(14).text('Mensualidad', 50, 245);
    doc.text(`$${baseAmount.toFixed(2)}`, 450, 245, { align: 'right' });

    if (discount.amount > 0) {
      doc.fillColor('#36D99C').text(`Descuento (${discount.percentage}%)`, 50, 270);
      doc.text(`-$${discount.amount.toFixed(2)}`, 450, 270, { align: 'right' });
      doc.fontSize(10).fillColor('#7E7E7E').text(discount.reason, 50, 290);
    }

    doc.moveTo(50, 320).lineTo(550, 320).stroke('#000');
    doc.fontSize(16).fillColor('#6236FF').text('TOTAL', 50, 340);
    doc.text(`$${finalAmount.toFixed(2)}`, 450, 340, { align: 'right' });

    // Methods
    doc.fontSize(12).fillColor('#7E7E7E').text('Métodos de pago:', 50, 380);
    methods.forEach((m: any, i: number) => {
      doc.fillColor('#000').text(`${m.method}: $${m.amount.toFixed(2)}`, 50, 400 + i * 20);
    });

    // Footer
    doc.fontSize(10).fillColor('#7E7E7E').text('Gracias por confiar en nosotros.', 50, 700, { align: 'center' });

    doc.end();

    await new Promise<void>((resolve, reject) => {
      stream.on('finish', () => resolve());
      stream.on('error', reject);
    });

    // Actualizar URL del recibo en BD
    await this.prisma.academyPayment.update({
      where: { id: paymentId },
      data: { receipt_url: filePath },
    });
    return { filePath, fileName };
  }
}
