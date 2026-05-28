import {
  Injectable, NotFoundException, ForbiddenException, BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

const STATUS_TRANSITIONS: Record<string, string[]> = {
  draft: ['published'],
  published: ['executor_chosen'],
  executor_chosen: ['in_progress'],
  in_progress: ['on_review', 'published'],
  on_review: ['completed', 'in_progress', 'published'],
  completed: [],
};

@Injectable()
export class TasksService {
  constructor(private prisma: PrismaService) {}

  private async getStatus(name: string) {
    const s = await this.prisma.taskStatus.findUnique({ where: { name } });
    if (!s) throw new BadRequestException(`Status ${name} not found`);
    return s;
  }

  private taskIncludes() {
    return {
      taskStatus: true,
      category: true,
      skills: { include: { skill: true } },
      customer: { select: { id: true, firstName: true, lastName: true } },
      executor: { select: { id: true, firstName: true, lastName: true } },
      _count: { select: { responses: true, comments: true } },
    };
  }

  async list(filters: {
    skillIds?: number[];
    categoryId?: number;
    urgentOnly?: boolean;
    sortByDeadline?: 'asc' | 'desc';
  }) {
    const publishedStatus = await this.getStatus('published');
    const now = new Date();
    const deadline24 = new Date(now.getTime() + 24 * 3600 * 1000);

    return this.prisma.task.findMany({
      where: {
        taskStatusId: publishedStatus.id,
        deleted: false,
        ...(filters.urgentOnly ? { deadline: { lte: deadline24 } } : {}),
        ...(filters.categoryId ? { categoryId: filters.categoryId } : {}),
        ...(filters.skillIds?.length
          ? { skills: { some: { skillId: { in: filters.skillIds } } } }
          : {}),
      },
      include: this.taskIncludes(),
      orderBy: filters.sortByDeadline
        ? { deadline: filters.sortByDeadline }
        : { createdAt: 'desc' },
    });
  }

  async getOne(id: number, currentUserId?: number) {
    const task = await this.prisma.task.findFirst({
      where: { id, deleted: false },
      include: {
        ...this.taskIncludes(),
        review: true,
        responses: {
          include: {
            responder: { select: { id: true, firstName: true, lastName: true, email: true } },
            status: true,
          },
        },
      },
    });
    if (!task) throw new NotFoundException('Task not found');

    // Draft visible only to owner
    if ((task.taskStatus as any).name === 'draft' && task.customerStudentId !== currentUserId) {
      throw new ForbiddenException('Not accessible');
    }

    return task;
  }

  async create(studentId: number, dto: {
    title: string; description: string; deadline: string;
    categoryId: number; skillIds?: number[];
  }) {
    const draftStatus = await this.getStatus('draft');
    const deadline = new Date(dto.deadline);
    if (deadline <= new Date()) throw new BadRequestException('Deadline must be in the future');

    const task = await this.prisma.task.create({
      data: {
        title: dto.title,
        description: dto.description,
        deadline,
        categoryId: dto.categoryId,
        taskStatusId: draftStatus.id,
        customerStudentId: studentId,
        ...(dto.skillIds?.length
          ? { skills: { create: dto.skillIds.map(id => ({ skillId: id })) } }
          : {}),
      },
      include: this.taskIncludes(),
    });

    await this.prisma.taskStatusHistory.create({
      data: { taskId: task.id, statusId: draftStatus.id, changedByStudentId: studentId },
    });

    return task;
  }

  async update(id: number, studentId: number, dto: {
    title?: string; description?: string; deadline?: string;
    categoryId?: number; skillIds?: number[];
  }) {
    const task = await this.prisma.task.findFirst({ where: { id, deleted: false }, include: { taskStatus: true } });
    if (!task) throw new NotFoundException('Task not found');
    if (task.customerStudentId !== studentId) throw new ForbiddenException('Not your task');
    if ((task.taskStatus as any).name !== 'draft') throw new ForbiddenException('Only draft tasks can be edited');

    const deadline = dto.deadline ? new Date(dto.deadline) : undefined;
    if (deadline && deadline <= new Date()) throw new BadRequestException('Deadline must be in the future');

    if (dto.skillIds !== undefined) {
      await this.prisma.taskSkill.deleteMany({ where: { taskId: id } });
    }

    return this.prisma.task.update({
      where: { id },
      data: {
        ...(dto.title ? { title: dto.title } : {}),
        ...(dto.description ? { description: dto.description } : {}),
        ...(deadline ? { deadline } : {}),
        ...(dto.categoryId ? { categoryId: dto.categoryId } : {}),
        ...(dto.skillIds?.length
          ? { skills: { create: dto.skillIds.map(sid => ({ skillId: sid })) } }
          : {}),
      },
      include: this.taskIncludes(),
    });
  }

  async delete(id: number, studentId: number) {
    const task = await this.prisma.task.findFirst({ where: { id, deleted: false }, include: { taskStatus: true } });
    if (!task) throw new NotFoundException('Task not found');
    if (task.customerStudentId !== studentId) throw new ForbiddenException('Not your task');

    const status = (task.taskStatus as any).name;
    if (['executor_chosen', 'in_progress', 'on_review', 'completed'].includes(status)) {
      throw new ForbiddenException('Cannot delete task after executor is chosen');
    }

    return this.prisma.task.update({
      where: { id },
      data: { deleted: true, deletedAt: new Date() },
    });
  }

  async transition(id: number, studentId: number, toStatus: string, options?: { rating?: number; reviewText?: string }) {
    const task = await this.prisma.task.findFirst({
      where: { id, deleted: false },
      include: { taskStatus: true, responses: { include: { status: true } } },
    });
    if (!task) throw new NotFoundException('Task not found');

    const currentStatus = (task.taskStatus as any).name;
    const allowed = STATUS_TRANSITIONS[currentStatus] || [];
    if (!allowed.includes(toStatus)) {
      throw new BadRequestException(`Cannot transition from ${currentStatus} to ${toStatus}`);
    }

    const isCustomer = task.customerStudentId === studentId;
    const isExecutor = task.executorStudentId === studentId;

    // Permission checks
    if (toStatus === 'published' && currentStatus === 'draft' && !isCustomer)
      throw new ForbiddenException('Only customer can publish');
    if (toStatus === 'on_review' && !isExecutor)
      throw new ForbiddenException('Only executor can submit for review');
    if (toStatus === 'completed' && !isCustomer)
      throw new ForbiddenException('Only customer can complete');
    if (toStatus === 'in_progress' && currentStatus === 'on_review' && !isCustomer)
      throw new ForbiddenException('Only customer can send back to work');
    if (toStatus === 'published' && currentStatus === 'in_progress' && !isCustomer)
      throw new ForbiddenException('Only customer can reopen');
    if (toStatus === 'published' && currentStatus === 'on_review' && !isCustomer)
      throw new ForbiddenException('Only customer can reopen');

    const newStatusObj = await this.getStatus(toStatus);

    let updateData: any = { taskStatusId: newStatusObj.id };

    if (toStatus === 'executor_chosen') {
      // This is handled in responses service (select executor)
      throw new BadRequestException('Use responses endpoint to choose executor');
    }

    // When reopening (changing executor), clear executor + reject all responses
    if (toStatus === 'published' && ['in_progress', 'on_review'].includes(currentStatus)) {
      // Optional: leave rating before reopening
      if (options?.rating && task.executorStudentId) {
        await this._createReviewIfAllowed(task, studentId, options.rating, options.reviewText);
      }
      updateData.executorStudentId = null;

      const rejectedStatus = await this.prisma.responseStatus.findUnique({ where: { name: 'rejected' } });
      await this.prisma.response.updateMany({
        where: { taskId: id },
        data: { responseStatusId: rejectedStatus.id },
      });
    }

    if (toStatus === 'completed') {
      if (!task.executorStudentId) throw new BadRequestException('No executor assigned');
      if (options?.rating) {
        await this._createReviewIfAllowed(task, studentId, options.rating, options.reviewText);
      }
    }

    await this.prisma.task.update({ where: { id }, data: updateData });
    await this.prisma.taskStatusHistory.create({
      data: { taskId: id, statusId: newStatusObj.id, changedByStudentId: studentId },
    });

    return this.getOne(id, studentId);
  }

  private async _createReviewIfAllowed(task: any, reviewerId: number, rating: number, reviewText?: string) {
    const existing = await this.prisma.review.findUnique({ where: { taskId: task.id } });
    if (existing) return; // already reviewed
    if (!task.executorStudentId) return;
    if (task.customerStudentId !== reviewerId) return;

    // For "completed" transition we temporarily allow; check status after update
    await this.prisma.review.create({
      data: {
        taskId: task.id,
        reviewerStudentId: reviewerId,
        reviewedStudentId: task.executorStudentId,
        rating,
        reviewText,
      },
    });
  }
}
