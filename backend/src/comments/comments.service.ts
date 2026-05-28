import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class CommentsService {
  constructor(private prisma: PrismaService) {}

  private commentSelect() {
    return {
      id: true,
      taskId: true,
      commentText: true,
      isPinned: true,
      createdAt: true,
      updatedAt: true,
      deleted: true,
      parentCommentId: true,
      author: { select: { id: true, firstName: true, lastName: true } },
    };
  }

  async getTaskComments(taskId: number) {
    const comments = await this.prisma.comment.findMany({
      where: { taskId, parentCommentId: null },
      select: {
        ...this.commentSelect(),
        replies: { select: this.commentSelect(), orderBy: { createdAt: 'asc' } },
      },
      orderBy: [{ isPinned: 'desc' }, { createdAt: 'asc' }],
    });
    return comments;
  }

  async create(studentId: number, taskId: number, commentText: string, parentCommentId?: number) {
    if (parentCommentId) {
      const parent = await this.prisma.comment.findUnique({ where: { id: parentCommentId } });
      if (!parent) throw new NotFoundException('Parent comment not found');
      if (parent.parentCommentId !== null) throw new BadRequestException('Max nesting level is 1');
    }

    return this.prisma.comment.create({
      data: { taskId, authorStudentId: studentId, commentText, parentCommentId: parentCommentId || null },
      select: {
        ...this.commentSelect(),
        replies: { select: this.commentSelect() },
      },
    });
  }

  async softDelete(studentId: number, commentId: number) {
    const comment = await this.prisma.comment.findUnique({ where: { id: commentId } });
    if (!comment) throw new NotFoundException('Comment not found');
    if (comment.authorStudentId !== studentId) throw new ForbiddenException('Not your comment');

    return this.prisma.comment.update({
      where: { id: commentId },
      data: { deleted: true, deletedAt: new Date(), commentText: '[удалено]' },
    });
  }

  async pin(studentId: number, commentId: number, taskId: number) {
    const task = await this.prisma.task.findUnique({ where: { id: taskId } });
    if (!task) throw new NotFoundException('Task not found');
    if (task.customerStudentId !== studentId && task.executorStudentId !== studentId)
      throw new ForbiddenException('Only task participants can pin');

    const comment = await this.prisma.comment.findUnique({ where: { id: commentId } });
    if (!comment) throw new NotFoundException('Comment not found');

    return this.prisma.comment.update({
      where: { id: commentId },
      data: { isPinned: !comment.isPinned },
    });
  }
}
