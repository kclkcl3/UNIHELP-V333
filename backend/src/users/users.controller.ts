import { Controller, Get, Post, Delete, Patch, Param, Body, Query, UseGuards, Request, ParseIntPipe } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { UsersService } from './users.service';

@ApiTags('users')
@Controller('users')
export class UsersController {
  constructor(private usersService: UsersService) {}

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  getMe(@Request() req) {
    return this.usersService.getProfile(req.user.id);
  }

  @Get('me/created-tasks')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiQuery({ name: 'statuses', required: false, type: String, isArray: true })
  getMyCreatedTasks(@Request() req, @Query('statuses') statuses?: string | string[]) {
    const arr = statuses ? (Array.isArray(statuses) ? statuses : [statuses]) : undefined;
    return this.usersService.getMyCreatedTasks(req.user.id, arr);
  }

  @Get('me/worker-tasks')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiQuery({ name: 'statuses', required: false, type: String, isArray: true })
  getMyWorkerTasks(@Request() req, @Query('statuses') statuses?: string | string[]) {
    const arr = statuses ? (Array.isArray(statuses) ? statuses : [statuses]) : undefined;
    return this.usersService.getMyWorkerTasks(req.user.id, arr);
  }

  @Get(':id')
  getProfile(@Param('id', ParseIntPipe) id: number) {
    return this.usersService.getProfile(id);
  }

  @Post('me/skills/:skillId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  addSkill(@Request() req, @Param('skillId', ParseIntPipe) skillId: number) {
    return this.usersService.addSkill(req.user.id, skillId);
  }

  @Delete('me/skills/:skillId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  removeSkill(@Request() req, @Param('skillId', ParseIntPipe) skillId: number) {
    return this.usersService.removeSkill(req.user.id, skillId);
  }

  @Patch('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  updateProfile(@Request() req, @Body() body: { firstName?: string; lastName?: string; middleName?: string }) {
    return this.usersService.updateProfile(req.user.id, body);
  }
}
