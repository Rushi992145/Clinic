import {
  Injectable,
  BadRequestException,
  UnauthorizedException,
  ServiceUnavailableException,
  Logger,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { ConfigService } from '@nestjs/config';
import { Model } from 'mongoose';
import * as bcrypt from 'bcrypt';
import { randomInt } from 'crypto';
import twilio from 'twilio';
import { Otp, OtpDocument } from './schemas/otp.schema';

@Injectable()
export class OtpService {
  private readonly logger = new Logger(OtpService.name);

  constructor(
    @InjectModel(Otp.name) private readonly otpModel: Model<OtpDocument>,
    private readonly configService: ConfigService,
  ) {}

  private get otpConfig() {
    return this.configService.get('app.otp') as {
      expiryMinutes: number;
      resendCooldownSeconds: number;
      maxAttempts: number;
      length: number;
    };
  }

  private get twilioConfig() {
    return this.configService.get('app.twilio') as {
      accountSid: string;
      authToken: string;
      smsFrom: string;
      enabled: boolean;
      sendInDevelopment: boolean;
    };
  }

  private generateOtpCode(length: number): string {
    const max = 10 ** length;
    const min = 10 ** (length - 1);
    return String(randomInt(min, max));
  }

  private async sendSmsOtp(mobileNumber: string, otp: string): Promise<void> {
    const cfg = this.twilioConfig;

    if (!cfg?.enabled || !cfg.accountSid || !cfg.authToken || !cfg.smsFrom) {
      this.logger.warn(
        `Twilio SMS skipped for ${mobileNumber}: missing TWILIO_ACCOUNT_SID/TWILIO_AUTH_TOKEN/TWILIO_SMS_FROM or TWILIO_ENABLED=false`,
      );
      return;
    }

    const to = mobileNumber.startsWith('+') ? mobileNumber : `+91${mobileNumber.replace(/\D/g, '')}`;
    const client = twilio(cfg.accountSid, cfg.authToken);

    await client.messages.create({
      from: cfg.smsFrom,
      to,
      body: `Your clinic OTP is ${otp}. It is valid for ${this.otpConfig.expiryMinutes} minutes.`,
    });
  }

  async sendOtp(mobileNumber: string): Promise<{
    message: string;
    expiresInMinutes: number;
    resendAvailableInSeconds: number;
    /** Only present in development for local testing */
    devOtp?: string;
  }> {
    const { expiryMinutes, resendCooldownSeconds, length } = this.otpConfig;

    const latest = await this.otpModel
      .findOne({ mobileNumber, isUsed: false })
      .sort({ createdAt: -1 });

    if (latest?.lastSentAt) {
      const elapsed = (Date.now() - latest.lastSentAt.getTime()) / 1000;
      if (elapsed < resendCooldownSeconds) {
        const wait = Math.ceil(resendCooldownSeconds - elapsed);
        throw new BadRequestException(
          `Please wait ${wait} seconds before requesting another OTP`,
        );
      }
    }

    // Invalidate previous unused OTPs
    await this.otpModel.updateMany(
      { mobileNumber, isUsed: false },
      { $set: { isUsed: true, usedAt: new Date() } },
    );

    const code = this.generateOtpCode(length);
    const otpHash = await bcrypt.hash(code, 10);
    const expiresAt = new Date(Date.now() + expiryMinutes * 60 * 1000);

    const otpRecord = await this.otpModel.create({
      mobileNumber,
      otpHash,
      expiresAt,
      attempts: 0,
      isUsed: false,
      lastSentAt: new Date(),
    });

    const nodeEnv = this.configService.get<string>('app.nodeEnv');
    const isDev = nodeEnv === 'development' || nodeEnv === 'test';
    const twilioEnabled = !!this.twilioConfig?.enabled;

    if (twilioEnabled && (!isDev || this.twilioConfig.sendInDevelopment)) {
      try {
        await this.sendSmsOtp(mobileNumber, code);
        this.logger.log(`OTP SMS sent to ${mobileNumber}`);
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        this.logger.error(`Failed to send OTP SMS to ${mobileNumber}: ${message}`);
        // Do not leave an unusable OTP behind. Otherwise a failed Twilio
        // delivery still blocks the patient during the resend cooldown.
        otpRecord.isUsed = true;
        otpRecord.usedAt = new Date();
        await otpRecord.save();
        throw new ServiceUnavailableException(
          'OTP could not be delivered. Please verify the phone number and SMS provider configuration.',
        );
      }
    } else if (isDev) {
      this.logger.log(`DEV OTP for ${mobileNumber}: [REDACTED - check response.devOtp]`);
    } else {
      this.logger.log(`OTP generated for ${mobileNumber}`);
    }

    return {
      message: 'OTP sent successfully',
      expiresInMinutes: expiryMinutes,
      resendAvailableInSeconds: resendCooldownSeconds,
      ...(isDev ? { devOtp: code } : {}),
    };
  }

  async verifyOtp(mobileNumber: string, otp: string): Promise<boolean> {
    const { maxAttempts } = this.otpConfig;

    const record = await this.otpModel
      .findOne({ mobileNumber, isUsed: false })
      .sort({ createdAt: -1 });

    if (!record) {
      throw new UnauthorizedException('OTP not found or already used');
    }

    if (record.expiresAt.getTime() < Date.now()) {
      record.isUsed = true;
      record.usedAt = new Date();
      await record.save();
      throw new UnauthorizedException('OTP has expired');
    }

    if (record.attempts >= maxAttempts) {
      record.isUsed = true;
      record.usedAt = new Date();
      await record.save();
      throw new UnauthorizedException('Maximum OTP verification attempts exceeded');
    }

    const valid = await bcrypt.compare(otp, record.otpHash);
    record.attempts += 1;

    if (!valid) {
      await record.save();
      const remaining = maxAttempts - record.attempts;
      throw new UnauthorizedException(
        remaining > 0
          ? `Invalid OTP. ${remaining} attempt(s) remaining`
          : 'Invalid OTP. Maximum attempts exceeded',
      );
    }

    record.isUsed = true;
    record.usedAt = new Date();
    await record.save();
    return true;
  }
}
