import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { NotificationsService } from './notifications.service';
import { Notification } from './schemas/notification.schema';
import { EMAIL_PROVIDER, WHATSAPP_PROVIDER } from './providers/notification.provider';
import { UsersService } from '../users/users.service';
import {
  NotificationChannel,
  NotificationStatus,
  NotificationType,
} from '../common/enums';
import { Types } from 'mongoose';

describe('NotificationsService', () => {
  let service: NotificationsService;
  const emailProvider = { send: jest.fn() };
  const whatsappProvider = { send: jest.fn() };

  const notificationModel = {
    create: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NotificationsService,
        { provide: getModelToken(Notification.name), useValue: notificationModel },
        { provide: EMAIL_PROVIDER, useValue: emailProvider },
        { provide: WHATSAPP_PROVIDER, useValue: whatsappProvider },
        { provide: UsersService, useValue: {} },
      ],
    }).compile();

    service = module.get(NotificationsService);
  });

  it('marks notification SENT after successful email', async () => {
    const doc = {
      _id: new Types.ObjectId(),
      status: NotificationStatus.PENDING,
      retryCount: 0,
      save: jest.fn().mockResolvedValue(true),
    };
    notificationModel.create.mockResolvedValue(doc);
    emailProvider.send.mockResolvedValue(undefined);

    await service.createAndSend({
      userId: new Types.ObjectId().toString(),
      type: NotificationType.GENERAL,
      channel: NotificationChannel.EMAIL,
      title: 'Test',
      message: 'Hello',
      email: 'test@example.com',
    });

    expect(emailProvider.send).toHaveBeenCalled();
    expect(doc.status).toBe(NotificationStatus.SENT);
  });

  it('marks FAILED when provider throws without failing caller', async () => {
    const doc = {
      _id: new Types.ObjectId(),
      status: NotificationStatus.PENDING,
      retryCount: 0,
      save: jest.fn().mockResolvedValue(true),
    };
    notificationModel.create.mockResolvedValue(doc);
    whatsappProvider.send.mockRejectedValue(new Error('twilio down'));

    await service.createAndSend({
      userId: new Types.ObjectId().toString(),
      type: NotificationType.APPOINTMENT_CONFIRMED,
      channel: NotificationChannel.WHATSAPP,
      title: 'Booked',
      message: 'Minimal info',
      mobileNumber: '9876543210',
    });

    expect(doc.status).toBe(NotificationStatus.FAILED);
    expect(doc.retryCount).toBe(1);
  });
});
