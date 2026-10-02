import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import twilio from 'twilio';
import {
  WhatsAppNotificationProvider,
  WhatsAppPayload,
} from '../../notifications/providers/notification.provider';

@Injectable()
export class TwilioWhatsAppProvider implements WhatsAppNotificationProvider {
  private readonly logger = new Logger(TwilioWhatsAppProvider.name);
  private client: ReturnType<typeof twilio> | null = null;

  constructor(private readonly configService: ConfigService) {
    const cfg = this.configService.get('app.twilio') as {
      accountSid: string;
      authToken: string;
      whatsappFrom: string;
      enabled: boolean;
    };
    if (cfg.enabled && cfg.accountSid && cfg.authToken) {
      this.client = twilio(cfg.accountSid, cfg.authToken);
    }
  }

  async send(payload: WhatsAppPayload): Promise<void> {
    const cfg = this.configService.get('app.twilio') as {
      whatsappFrom: string;
      enabled: boolean;
    };

    if (!cfg.enabled || !this.client) {
      this.logger.debug(`WhatsApp skipped (disabled): ${payload.to}`);
      return;
    }

    const to = payload.to.startsWith('whatsapp:')
      ? payload.to
      : `whatsapp:+91${payload.to.replace(/\D/g, '').slice(-10)}`;

    await this.client.messages.create({
      from: cfg.whatsappFrom,
      to,
      body: payload.message,
    });
  }
}
