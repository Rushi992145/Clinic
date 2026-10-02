export interface EmailPayload {
  to: string;
  subject: string;
  message: string;
  templateParams?: Record<string, string>;
}

export interface WhatsAppPayload {
  to: string;
  message: string;
}

export interface EmailNotificationProvider {
  send(payload: EmailPayload): Promise<void>;
}

export interface WhatsAppNotificationProvider {
  send(payload: WhatsAppPayload): Promise<void>;
}

export const EMAIL_PROVIDER = Symbol('EMAIL_PROVIDER');
export const WHATSAPP_PROVIDER = Symbol('WHATSAPP_PROVIDER');
