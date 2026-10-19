import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash } from 'crypto';
import twilio from 'twilio';
import { AgentService } from '../agent/agent.service';
import { WHATSAPP_PROVIDER } from '../notifications/providers/notification.provider';
import type { WhatsAppPayload, WhatsAppNotificationProvider } from '../notifications/providers/notification.provider';

@Injectable()
export class WhatsAppWebhookService {
  private readonly logger = new Logger(WhatsAppWebhookService.name);
  private readonly processed = new Set<string>();
  private readonly pendingConfirmations = new Set<string>();
  private readonly maxProcessed = 5000;

  constructor(
    private readonly config: ConfigService,
    private readonly agent: AgentService,
    @Inject(WHATSAPP_PROVIDER)
    private readonly whatsapp: WhatsAppNotificationProvider,
  ) {}

  verifyRequest(url: string, signature: string | undefined, params: Record<string, string>): boolean {
    const cfg = this.config.get('app.twilio') as {
      authToken: string;
      webhookUrl: string;
      validateWebhook: boolean;
    };
    if (!cfg.validateWebhook) return true;
    if (!cfg.authToken || !signature) return false;
    const validationUrl = cfg.webhookUrl || url;
    return twilio.validateRequest(cfg.authToken, signature, validationUrl, params);
  }

  async handleMessage(input: { from: string; body: string; messageId: string }): Promise<void> {
    const phoneNumber = this.normalizePhone(input.from);
    const channelUserId = `whatsapp:${phoneNumber}`;
    const dedupeKey = input.messageId || createHash('sha256').update(`${channelUserId}:${input.body}`).digest('hex');

    if (this.processed.has(dedupeKey)) return;
    this.processed.add(dedupeKey);
    if (this.processed.size > this.maxProcessed) {
      const oldest = this.processed.values().next().value;
      if (oldest) this.processed.delete(oldest);
    }

    const inboundText = input.body.trim();
    const response = this.pendingConfirmations.has(channelUserId)
      ? await this.agent.resumeWhatsAppMessage({ channelUserId, text: inboundText })
      : await this.agent.sendWhatsAppMessage({
          channelUserId,
          messageId: input.messageId || dedupeKey,
          text: inboundText,
          phoneNumber,
        });

    if (response?.state === 'needs_confirmation') {
      this.pendingConfirmations.add(channelUserId);
    } else {
      this.pendingConfirmations.delete(channelUserId);
    }
    const outputText = typeof response?.text === 'string' ? response.text : 'I could not process that request. Please try again.';
    await this.whatsapp.send({ to: phoneNumber, message: outputText } satisfies WhatsAppPayload);
  }

  private normalizePhone(value: string): string {
    const digits = value.replace(/^whatsapp:/i, '').replace(/\D/g, '');
    return digits.length === 10 ? `+91${digits}` : `+${digits}`;
  }
}
