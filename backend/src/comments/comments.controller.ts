import { Controller, Get, Post, Delete, Patch, Param, Body, UseGuards, Request, ParseIntPipe } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CommentsService } from './comments.service';

@ApiTags('comments')
@Controller('tasks/:taskId/comments')
export class CommentsController {
  constructor(private commentsService: CommentsService) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  getAll(@Param('taskId', ParseIntPipe) taskId: number) {
    return this.commentsService.getTaskComments(taskId);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  create(
    @Param('taskId', ParseIntPipe) taskId: number,
    @Request() req,
    @Body() body: { commentText: string; parentCommentId?: number },
  ) {
    return this.commentsService.create(req.user.id, taskId, body.commentText, body.parentCommentId);
  }

  @Delete(':commentId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  delete(@Param('commentId', ParseIntPipe) commentId: number, @Request() req) {
    return this.commentsService.softDelete(req.user.id, commentId);
  }

  @Patch(':commentId/pin')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  pin(
    @Param('taskId', ParseIntPipe) taskId: number,
    @Param('commentId', ParseIntPipe) commentId: number,
    @Request() req,
  ) {
    return this.commentsService.pin(req.user.id, commentId, taskId);
  }
}
