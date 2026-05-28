import { Controller, Post, Param, Body, UseGuards, Request, ParseIntPipe } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ReviewsService } from './reviews.service';

@ApiTags('reviews')
@Controller('tasks/:taskId/review')
export class ReviewsController {
  constructor(private reviewsService: ReviewsService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  create(
    @Param('taskId', ParseIntPipe) taskId: number,
    @Request() req,
    @Body() body: { rating: number; reviewText?: string },
  ) {
    return this.reviewsService.create(req.user.id, taskId, body.rating, body.reviewText);
  }
}
