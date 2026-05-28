import {
  Controller, Get, Post, Patch, Delete, Body, Param, Query,
  UseGuards, Request, ParseIntPipe, Optional,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { TasksService } from './tasks.service';

@ApiTags('tasks')
@Controller('tasks')
export class TasksController {
  constructor(private tasksService: TasksService) {}

  @Get()
  @ApiQuery({ name: 'skillIds', required: false, type: Number, isArray: true })
  @ApiQuery({ name: 'categoryId', required: false, type: Number })
  @ApiQuery({ name: 'urgentOnly', required: false, type: Boolean })
  @ApiQuery({ name: 'sortByDeadline', required: false, enum: ['asc', 'desc'] })
  list(
    @Query('skillIds') skillIds?: string | string[],
    @Query('categoryId') categoryId?: string,
    @Query('urgentOnly') urgentOnly?: string,
    @Query('sortByDeadline') sortByDeadline?: 'asc' | 'desc',
  ) {
    const ids = skillIds
      ? (Array.isArray(skillIds) ? skillIds : [skillIds]).map(Number)
      : undefined;
    return this.tasksService.list({
      skillIds: ids,
      categoryId: categoryId ? Number(categoryId) : undefined,
      urgentOnly: urgentOnly === 'true',
      sortByDeadline,
    });
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  getOne(@Param('id', ParseIntPipe) id: number, @Request() req) {
    return this.tasksService.getOne(id, req.user?.id);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  create(@Request() req, @Body() body: any) {
    return this.tasksService.create(req.user.id, body);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  update(@Param('id', ParseIntPipe) id: number, @Request() req, @Body() body: any) {
    return this.tasksService.update(id, req.user.id, body);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  delete(@Param('id', ParseIntPipe) id: number, @Request() req) {
    return this.tasksService.delete(id, req.user.id);
  }

  @Post(':id/transition')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  transition(
    @Param('id', ParseIntPipe) id: number,
    @Request() req,
    @Body() body: { status: string; rating?: number; reviewText?: string },
  ) {
    return this.tasksService.transition(id, req.user.id, body.status, {
      rating: body.rating,
      reviewText: body.reviewText,
    });
  }
}
