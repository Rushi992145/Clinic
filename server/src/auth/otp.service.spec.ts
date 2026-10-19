import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { ConfigService } from '@nestjs/config';
import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import { OtpService } from './otp.service';
import { Otp } from './schemas/otp.schema';
import * as bcrypt from 'bcrypt';

jest.mock('twilio', () => {
  return {
    __esModule: true,
    default: jest.fn(() => ({
      messages: {
        create: jest.fn().mockResolvedValue({ sid: 'SM123' }),
      },
    })),
  };
});

describe('OtpService', () => {
  let service: OtpService;
  const otpDocs: Array<Record<string, unknown>> = [];

  const mockOtpModel = {
    findOne: jest.fn().mockReturnValue({
      sort: jest.fn().mockResolvedValue(null),
    }),
    updateMany: jest.fn().mockResolvedValue({}),
    create: jest.fn().mockImplementation(async (doc) => {
      otpDocs.push(doc);
      return doc;
    }),
  };

  const configService = {
    get: jest.fn((key: string) => {
      if (key === 'app.otp') {
        return {
          expiryMinutes: 5,
          resendCooldownSeconds: 60,
          maxAttempts: 5,
          length: 6,
        };
      }
      if (key === 'app.nodeEnv') return 'development';
      return undefined;
    }),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    otpDocs.length = 0;
    mockOtpModel.findOne.mockReturnValue({
      sort: jest.fn().mockResolvedValue(null),
    });

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OtpService,
        { provide: getModelToken(Otp.name), useValue: mockOtpModel },
        { provide: ConfigService, useValue: configService },
      ],
    }).compile();

    service = module.get(OtpService);
  });

  it('sends OTP and returns devOtp in development', async () => {
    const result = await service.sendOtp('9876543210');
    expect(result.message).toContain('OTP sent');
    expect(result.devOtp).toMatch(/^\d{6}$/);
    expect(mockOtpModel.create).toHaveBeenCalled();
    const created = mockOtpModel.create.mock.calls[0][0];
    expect(created.otpHash).toBeDefined();
    expect(created.otpHash).not.toBe(result.devOtp);
  });

  it('does not send SMS in development even when Twilio is enabled', async () => {
    const originalGet = configService.get;
    configService.get = jest.fn((key: string) => {
      if (key === 'app.twilio') {
        return {
          accountSid: 'AC123',
          authToken: 'auth123',
          smsFrom: '+13252084334',
          enabled: true,
        };
      }
      return originalGet(key);
    });

    const twilio = jest.requireMock('twilio').default as jest.Mock;
    const result = await service.sendOtp('9876543210');

    expect(result.devOtp).toMatch(/^\d{6}$/);
    expect(twilio).not.toHaveBeenCalled();
  });

  it('sends OTP via Twilio SMS in production', async () => {
    configService.get = jest.fn((key: string) => {
      if (key === 'app.otp') {
        return {
          expiryMinutes: 5,
          resendCooldownSeconds: 60,
          maxAttempts: 5,
          length: 6,
        };
      }
      if (key === 'app.nodeEnv') return 'production';
      if (key === 'app.twilio') {
        return {
          accountSid: 'AC123',
          authToken: 'auth123',
          smsFrom: '+13252084334',
          enabled: true,
        };
      }
      return undefined;
    });

    const twilio = jest.requireMock('twilio').default as jest.Mock;
    const send = twilio.mock.results[0]?.value?.messages?.create ?? null;

    await service.sendOtp('9876543210');

    expect(twilio).toHaveBeenCalledWith('AC123', 'auth123');
    expect(send || twilio.mock.results[0]?.value?.messages?.create).toBeTruthy();
    const client = twilio.mock.results[0]?.value;
    expect(client.messages.create).toHaveBeenCalledWith(
      expect.objectContaining({
        from: '+13252084334',
        to: '+919876543210',
        body: expect.stringContaining('OTP'),
      }),
    );
  });

  it('enforces resend cooldown', async () => {
    mockOtpModel.findOne.mockReturnValue({
      sort: jest.fn().mockResolvedValue({
        lastSentAt: new Date(),
        isUsed: false,
      }),
    });
    await expect(service.sendOtp('9876543210')).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('verifies valid OTP', async () => {
    const code = '123456';
    const otpHash = await bcrypt.hash(code, 10);
    const record = {
      otpHash,
      expiresAt: new Date(Date.now() + 60000),
      attempts: 0,
      isUsed: false,
      save: jest.fn().mockResolvedValue(true),
    };
    mockOtpModel.findOne.mockReturnValue({
      sort: jest.fn().mockResolvedValue(record),
    });

    await expect(service.verifyOtp('9876543210', code)).resolves.toBe(true);
    expect(record.isUsed).toBe(true);
  });

  it('rejects invalid OTP', async () => {
    const otpHash = await bcrypt.hash('123456', 10);
    const record = {
      otpHash,
      expiresAt: new Date(Date.now() + 60000),
      attempts: 0,
      isUsed: false,
      save: jest.fn().mockResolvedValue(true),
    };
    mockOtpModel.findOne.mockReturnValue({
      sort: jest.fn().mockResolvedValue(record),
    });

    await expect(service.verifyOtp('9876543210', '000000')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });
});
