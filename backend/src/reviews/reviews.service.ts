import { Injectable, BadRequestException, ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ReviewsService {
  constructor(private prisma: PrismaService) {}

  async create(reviewerId: number, taskId: number, rating: number, reviewText?: string) {
    if (rating < 1 || rating > 5) throw new BadRequestException('Rating must be 1-5');

    const task = await this.prisma.task.findFirst({
      where: { id: taskId },
      include: { taskStatus: true },
    });
    if (!task) throw new NotFoundException('Task not found');
    if ((task.taskStatus as any).name !== 'completed')
      throw new BadRequestException('Task must be completed to leave a review');
    if (task.customerStudentId !== reviewerId)
      throw new ForbiddenException('Only customer can leave review');
    if (!task.executorStudentId) throw new BadRequestException('No executor');
    if (reviewerId === task.executorStudentId) throw new ForbiddenException('Cannot review yourself');

    const existing = await this.prisma.review.findUnique({ where: { taskId } });
    if (existing) throw new ConflictException('Review already exists');

    return this.prisma.review.create({
      data: {
        taskId,
        reviewerStudentId: reviewerId,
        reviewedStudentId: task.executorStudentId,
        rating,
        reviewText,
      },
    });
  }
}
