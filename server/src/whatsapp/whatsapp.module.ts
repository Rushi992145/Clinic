import { Module } from '@nestjs/common';
import { AgentModule } from '../agent/agent.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { WhatsAppController } from './whatsapp.controller';
import { WhatsAppWebhookService } from './whatsapp.service';

@Module({
  imports: [AgentModule, NotificationsModule],
  controllers: [WhatsAppController],
  providers: [WhatsAppWebhookService],
})
export class WhatsAppModule {}
