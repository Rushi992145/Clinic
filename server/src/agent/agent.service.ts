import {
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, randomUUID } from 'crypto';
import type { AuthUser } from '../common/decorators';
import type { AgentMessageDto, AgentResumeDto } from './dto/agent-chat.dto';

@Injectable()
export class AgentService {
  private readonly baseUrl: string;
  private readonly internalToken: string;

  constructor(private readonly config: ConfigService) {
    this.baseUrl = (config.get<string>('app.agent.baseUrl') || 'http://127.0.0.1:4100').replace(/\/$/, '');
    this.internalToken = config.get<string>('app.agent.internalToken') || '';
  }

  async sendMessage(dto: AgentMessageDto, user: AuthUser, accessToken: string) {
    const conversationId = dto.conversationId || randomUUID();
    return this.call('/internal/agent/messages', {
      channel: 'web',
      // This value is an internal routing key. It is never accepted from the model.
      channel_user_id: `web:${user.userId}:${conversationId}`,
      message_id: dto.messageId || randomUUID(),
      text: dto.text,
      auth_context: { type: 'website_authenticated', access_token: accessToken },
    });
  }

  async resume(dto: AgentResumeDto, accessToken: string) {
    return this.call('/internal/agent/resume', {
      thread_id: dto.threadId,
      text: dto.text,
      auth_context: { type: 'website_authenticated', access_token: accessToken },
    });
  }

  async sendWhatsAppMessage(input: {
    channelUserId: string;
    messageId: string;
    text: string;
    phoneNumber: string;
  }) {
    return this.call('/internal/agent/messages', {
      channel: 'whatsapp',
      channel_user_id: input.channelUserId,
      message_id: input.messageId,
      text: input.text,
      phone_number: input.phoneNumber,
    });
  }

  async resumeWhatsAppMessage(input: {
    channelUserId: string;
    text: string;
  }) {
    const threadId = createHash('sha256')
      .update(`whatsapp:${input.channelUserId}`)
      .digest('hex');
    return this.call('/internal/agent/resume', {
      thread_id: threadId,
      text: input.text,
    });
  }

  private async call(path: string, body: Record<string, unknown>) {
    if (!this.internalToken) {
      throw new ServiceUnavailableException('Agent service is not configured');
    }

    let response: Response;
    try {
      response = await fetch(`${this.baseUrl}${path}`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-agent-internal-token': this.internalToken,
        },
        body: JSON.stringify(body),
      });
    } catch {
      throw new ServiceUnavailableException('Agent service is unavailable');
    }

    const payload = await response.json().catch(() => null);
    if (response.status === 401) throw new UnauthorizedException('Agent service rejected the request');
    if (!response.ok) throw new ServiceUnavailableException('Agent service failed to process the request');
    return payload;
  }
}
