import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class SkillsService {
  constructor(private prisma: PrismaService) {}

  findAll() {
    return this.prisma.skill.findMany({ orderBy: { name: 'asc' } });
  }

  create(name: string, description?: string) {
    return this.prisma.skill.create({ data: { name, description } });
  }
}
