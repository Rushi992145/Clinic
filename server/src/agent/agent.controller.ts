import {
  Body,
  Controller,
  Headers,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser, Roles } from '../common/decorators';
import type { AuthUser } from '../common/decorators';
import { Role } from '../common/enums';
import { AgentService } from './agent.service';
import { AgentMessageDto, AgentResumeDto } from './dto/agent-chat.dto';

@ApiTags('Agent')
@ApiBearerAuth()
@Controller({ path: 'chat', version: '1' })
export class AgentController {
  constructor(private readonly agentService: AgentService) {}

  @Post('messages')
  @Roles(Role.PATIENT)
  @ApiOperation({ summary: 'Send an authenticated patient message to the booking agent' })
  sendMessage(
    @Body() dto: AgentMessageDto,
    @CurrentUser() user: AuthUser,
    @Headers('authorization') authorization?: string,
  ) {
    return this.agentService.sendMessage(dto, user, this.accessToken(authorization));
  }

  @Post('resume')
  @Roles(Role.PATIENT)
  @ApiOperation({ summary: 'Resume an interrupted agent confirmation workflow' })
  resume(
    @Body() dto: AgentResumeDto,
    @Headers('authorization') authorization?: string,
  ) {
    return this.agentService.resume(dto, this.accessToken(authorization));
  }

  private accessToken(authorization?: string): string {
    const match = /^Bearer\s+(.+)$/i.exec(authorization || '');
    if (!match) throw new UnauthorizedException('Authentication token is required');
    return match[1];
  }
}
