import { Controller, Get, Post, Delete, Param, Body, UseGuards, Request, ParseIntPipe } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ResponsesService } from './responses.service';

@ApiTags('responses')
@Controller()
export class ResponsesController {
  constructor(private responsesService: ResponsesService) {}

  @Post('tasks/:taskId/responses')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  create(
    @Param('taskId', ParseIntPipe) taskId: number,
    @Request() req,
    @Body() body: { commentText: string },
  ) {
    return this.responsesService.create(req.user.id, taskId, body.commentText);
  }

  @Get('tasks/:taskId/responses')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  getTaskResponses(@Param('taskId', ParseIntPipe) taskId: number, @Request() req) {
    return this.responsesService.getTaskResponses(taskId, req.user.id);
  }

  @Post('responses/:id/accept')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  accept(@Param('id', ParseIntPipe) id: number, @Request() req) {
    return this.responsesService.acceptResponse(req.user.id, id);
  }

  @Delete('responses/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  withdraw(@Param('id', ParseIntPipe) id: number, @Request() req) {
    return this.responsesService.withdraw(req.user.id, id);
  }
}
