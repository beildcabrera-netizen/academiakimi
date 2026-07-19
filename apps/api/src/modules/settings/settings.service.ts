import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class SettingsService {
  constructor(private prisma: PrismaService) {}

  async getTemplates() {
    return this.prisma.messageTemplate.findMany({ orderBy: { created_at: 'desc' } });
  }

  async upsertTemplate(data: { code: string; name: string; message: string; placeholders?: string[]; is_active?: boolean }) {
    const existing = await this.prisma.messageTemplate.findUnique({ where: { code: data.code } });
    if (existing) {
      return this.prisma.messageTemplate.update({
        where: { code: data.code },
        data: {
          name: data.name,
          message: data.message,
          placeholders: (data.placeholders || existing.placeholders) as any,
          is_active: data.is_active ?? existing.is_active,
        }
      });
    }
    return this.prisma.messageTemplate.create({
      data: {
        code: data.code,
        name: data.name,
        message: data.message,
        placeholders: data.placeholders || [],
        is_active: data.is_active ?? true,
      }
    });
  }

  async deleteTemplate(code: string) {
    return this.prisma.messageTemplate.delete({ where: { code } });
  }

  async getTemplateByCode(code: string) {
    return this.prisma.messageTemplate.findUnique({ where: { code } });
  }

  async renderTemplate(code: string, data: Record<string, string>) {
    const template = await this.prisma.messageTemplate.findUnique({ where: { code } });
    if (!template) return null;
    let message = (template as any).message;
    for (const [key, value] of Object.entries(data)) {
      message = message.replace(new RegExp(`{${key}}`, 'g'), value);
    }
    return message;
  }
}
