import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async getProfile(id: number) {
    const student = await this.prisma.student.findUnique({
      where: { id },
      include: {
        skills: { include: { skill: true } },
        reviewsReceived: {
          include: { reviewer: { select: { id: true, firstName: true, lastName: true } }, task: { select: { id: true, title: true } } },
          orderBy: { createdAt: 'desc' },
        },
      },
    });
    if (!student) throw new NotFoundException('Student not found');

    const rating = await this.calcRating(id);
    const completedAsExecutor = await this.prisma.task.count({
      where: { executorStudentId: id, taskStatus: { name: 'completed' } },
    });
    const createdTasks = await this.prisma.task.count({ where: { customerStudentId: id, deleted: false } });

    const { passwordHash, ...safe } = student as any;
    return { ...safe, rating, completedAsExecutor, createdTasks };
  }

  async calcRating(studentId: number): Promise<number> {
    const result = await this.prisma.review.aggregate({
      where: { reviewedStudentId: studentId },
      _avg: { rating: true },
      _count: true,
    });
    return Math.round((result._avg.rating || 0) * 100) / 100;
  }

  async getMyCreatedTasks(studentId: number, statuses?: string[]) {
    const statusFilter = statuses?.length
      ? { taskStatus: { name: { in: statuses } } }
      : {};

    return this.prisma.task.findMany({
      where: { customerStudentId: studentId, deleted: false, ...statusFilter },
      include: {
        taskStatus: true,
        category: true,
        skills: { include: { skill: true } },
        customer: { select: { id: true, firstName: true, lastName: true } },
        executor: { select: { id: true, firstName: true, lastName: true } },
        _count: { select: { responses: true, comments: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getMyWorkerTasks(studentId: number, statuses?: string[]) {
    const whereStatus = statuses?.length ? { taskStatus: { name: { in: statuses } } } : {};

    const asExecutor = await this.prisma.task.findMany({
      where: {
        executorStudentId: studentId,
        deleted: false,
        ...whereStatus,
      },
      include: {
        taskStatus: true,
        category: true,
        skills: { include: { skill: true } },
        customer: { select: { id: true, firstName: true, lastName: true } },
        _count: { select: { responses: true, comments: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Pending responses
    const pendingResponses = await this.prisma.response.findMany({
      where: {
        responderStudentId: studentId,
        status: { name: 'pending' },
      },
      include: {
        task: {
          include: {
            taskStatus: true,
            category: true,
            skills: { include: { skill: true } },
            customer: { select: { id: true, firstName: true, lastName: true } },
            _count: { select: { responses: true, comments: true } },
          },
        },
      },
    });

    const pendingTasks = pendingResponses.map(r => ({
      ...r.task,
      myResponseStatus: 'pending',
    }));

    // Merge, deduplicate
    const ids = new Set(asExecutor.map(t => t.id));
    const all = [...asExecutor, ...pendingTasks.filter(t => !ids.has(t.id))];
    return all;
  }

  async addSkill(studentId: number, skillId: number) {
    return this.prisma.studentSkill.upsert({
      where: { studentId_skillId: { studentId, skillId } },
      update: {},
      create: { studentId, skillId },
    });
  }

  async removeSkill(studentId: number, skillId: number) {
    return this.prisma.studentSkill.deleteMany({ where: { studentId, skillId } });
  }

  async updateProfile(studentId: number, data: { firstName?: string; lastName?: string; middleName?: string }) {
    return this.prisma.student.update({ where: { id: studentId }, data });
  }
}
