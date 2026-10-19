import {
  Body,
  Controller,
  Headers,
  HttpCode,
  HttpStatus,
  Post,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';
import { Public } from '../common/decorators';
import { WhatsAppWebhookService } from './whatsapp.service';

@Controller({ path: 'integrations/whatsapp', version: '1' })
export class WhatsAppController {
  constructor(private readonly webhook: WhatsAppWebhookService) {}

  @Public()
  @Post('webhook')
  @HttpCode(HttpStatus.OK)
  async receive(
    @Req() request: Request,
    @Headers('x-twilio-signature') signature: string | undefined,
    @Body() body: Record<string, string>,
  ): Promise<{ received: boolean }> {
    const url = `${request.protocol}://${request.get('host')}${request.originalUrl}`;
    if (!this.webhook.verifyRequest(url, signature, body)) {
      return { received: false };
    }

    const from = body.From;
    const message = body.Body?.trim();
    if (!from || !message) return { received: true };

    await this.webhook.handleMessage({
      from,
      body: message,
      messageId: body.MessageSid || body.SmsMessageSid || '',
    });
    return { received: true };
  }
}
