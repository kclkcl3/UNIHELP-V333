import { Injectable, NotFoundException, ForbiddenException, BadRequestException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ResponsesService {
  constructor(private prisma: PrismaService) {}

  async create(studentId: number, taskId: number, commentText: string) {
    const task = await this.prisma.task.findFirst({
      where: { id: taskId, deleted: false },
      include: { taskStatus: true },
    });
    if (!task) throw new NotFoundException('Task not found');
    if ((task.taskStatus as any).name !== 'published')
      throw new BadRequestException('Task is not accepting responses');
    if (task.customerStudentId === studentId)
      throw new ForbiddenException('Cannot respond to your own task');

    const existing = await this.prisma.response.findFirst({ where: { taskId, responderStudentId: studentId } });
    if (existing) throw new ConflictException('Already responded');

    const pendingStatus = await this.prisma.responseStatus.findUnique({ where: { name: 'pending' } });

    const response = await this.prisma.response.create({
      data: {
        taskId,
        responderStudentId: studentId,
        responseStatusId: pendingStatus.id,
        commentText,
      },
      include: {
        responder: { select: { id: true, firstName: true, lastName: true, email: true } },
        status: true,
      },
    });

    await this.prisma.responseStatusHistory.create({
      data: { responseId: response.id, statusId: pendingStatus.id, changedByStudentId: studentId },
    });

    return response;
  }

  async withdraw(studentId: number, responseId: number) {
    const response = await this.prisma.response.findFirst({
      where: { id: responseId },
      include: { status: true },
    });
    if (!response) throw new NotFoundException('Response not found');
    if (response.responderStudentId !== studentId) throw new ForbiddenException('Not your response');
    if ((response.status as any).name !== 'pending')
      throw new BadRequestException('Can only withdraw pending responses');

    const withdrawnStatus = await this.prisma.responseStatus.findUnique({ where: { name: 'withdrawn' } });
    const updated = await this.prisma.response.update({
      where: { id: responseId },
      data: { responseStatusId: withdrawnStatus.id },
    });

    await this.prisma.responseStatusHistory.create({
      data: { responseId, statusId: withdrawnStatus.id, changedByStudentId: studentId },
    });

    return updated;
  }

  async acceptResponse(customerId: number, responseId: number) {
    const response = await this.prisma.response.findFirst({
      where: { id: responseId },
      include: { task: { include: { taskStatus: true } }, status: true },
    });
    if (!response) throw new NotFoundException('Response not found');
    if (response.task.customerStudentId !== customerId) throw new ForbiddenException('Not your task');
    if ((response.status as any).name !== 'pending') throw new BadRequestException('Response is not pending');
    if ((response.task.taskStatus as any).name !== 'published')
      throw new BadRequestException('Task is not in published status');

    const acceptedStatus = await this.prisma.responseStatus.findUnique({ where: { name: 'accepted' } });
    const rejectedStatus = await this.prisma.responseStatus.findUnique({ where: { name: 'rejected' } });
    const executorChosenStatus = await this.prisma.taskStatus.findUnique({ where: { name: 'executor_chosen' } });
    const inProgressStatus = await this.prisma.taskStatus.findUnique({ where: { name: 'in_progress' } });

    // Accept this response
    await this.prisma.response.update({
      where: { id: responseId },
      data: { responseStatusId: acceptedStatus.id },
    });

    // Reject all others
    await this.prisma.response.updateMany({
      where: { taskId: response.taskId, id: { not: responseId }, responseStatusId: { not: rejectedStatus.id } },
      data: { responseStatusId: rejectedStatus.id },
    });

    // Update task
    await this.prisma.task.update({
      where: { id: response.taskId },
      data: {
        executorStudentId: response.responderStudentId,
        taskStatusId: inProgressStatus.id,
      },
    });

    await this.prisma.taskStatusHistory.create({
      data: { taskId: response.taskId, statusId: inProgressStatus.id, changedByStudentId: customerId },
    });

    return this.prisma.task.findUnique({
      where: { id: response.taskId },
      include: {
        taskStatus: true,
        executor: { select: { id: true, firstName: true, lastName: true } },
      },
    });
  }

  async getTaskResponses(taskId: number, studentId: number) {
    const task = await this.prisma.task.findFirst({ where: { id: taskId } });
    if (!task) throw new NotFoundException('Task not found');
    if (task.customerStudentId !== studentId) throw new ForbiddenException('Not your task');

    return this.prisma.response.findMany({
      where: { taskId },
      include: {
        responder: {
          select: {
            id: true, firstName: true, lastName: true,
            skills: { include: { skill: true } },
            reviewsReceived: { select: { rating: true } },
          },
        },
        status: true,
      },
      orderBy: { createdAt: 'asc' },
    });
  }
}
