import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import emailjs from '@emailjs/nodejs';
import {
  EmailNotificationProvider,
  EmailPayload,
} from '../../notifications/providers/notification.provider';

@Injectable()
export class EmailJsProvider implements EmailNotificationProvider {
  private readonly logger = new Logger(EmailJsProvider.name);

  constructor(private readonly configService: ConfigService) {}

  async send(payload: EmailPayload): Promise<void> {
    const cfg = this.configService.get('app.emailjs') as {
      serviceId: string;
      templateId: string;
      publicKey: string;
      privateKey: string;
      enabled: boolean;
    };

    if (!cfg.enabled) {
      this.logger.debug(`Email skipped (disabled): ${payload.subject} -> ${payload.to}`);
      return;
    }

    if (!cfg.serviceId || !cfg.templateId) {
      this.logger.warn('EmailJS not configured; skipping email');
      return;
    }

    await emailjs.send(
      cfg.serviceId,
      cfg.templateId,
      {
        to_email: payload.to,
        subject: payload.subject,
        message: payload.message,
        ...payload.templateParams,
      },
      {
        publicKey: cfg.publicKey,
        privateKey: cfg.privateKey,
      },
    );
  }
}
