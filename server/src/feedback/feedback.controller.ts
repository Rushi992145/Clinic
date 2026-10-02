import { Controller, Get, Post, Body, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { FeedbackService } from './feedback.service';
import { CreateFeedbackDto } from './dto/feedback.dto';
import { CurrentUser, Roles } from '../common/decorators';
import type { AuthUser } from '../common/decorators';
import { Role } from '../common/enums';
import { PaginationQueryDto } from '../common/dto/pagination.dto';

@ApiTags('Feedback')
@ApiBearerAuth()
@Controller({ path: 'feedback', version: '1' })
export class FeedbackController {
  constructor(private readonly service: FeedbackService) {}

  @Post()
  @Roles(Role.PATIENT)
  create(@Body() dto: CreateFeedbackDto, @CurrentUser() user: AuthUser) {
    return this.service.create(dto, user);
  }

  @Get()
  @Roles(Role.ADMIN, Role.DOCTOR)
  findAll(
    @CurrentUser() user: AuthUser,
    @Query() pagination: PaginationQueryDto,
    @Query('doctorId') doctorId?: string,
  ) {
    return this.service.findAll(user, pagination.page, pagination.limit, doctorId);
  }
}
