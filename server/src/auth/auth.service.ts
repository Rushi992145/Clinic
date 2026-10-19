import {
  Injectable,
  UnauthorizedException,
  ForbiddenException,
  Logger,
  ConflictException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { randomBytes } from 'crypto';
import { UsersService } from '../users/users.service';
import { OtpService } from './otp.service';
import { RefreshToken, RefreshTokenDocument } from './schemas/refresh-token.schema';
import { normalizeMobileNumber, hashToken, toObjectId } from '../common/utils';
import { Role } from '../common/enums';
import {
  PatientProfile,
  PatientProfileDocument,
} from '../patients/schemas/patient-profile.schema';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly usersService: UsersService,
    private readonly otpService: OtpService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    @InjectModel(RefreshToken.name)
    private readonly refreshTokenModel: Model<RefreshTokenDocument>,
    @InjectModel(PatientProfile.name)
    private readonly patientProfileModel: Model<PatientProfileDocument>,
  ) {}

  async sendOtp(mobileNumber: string) {
    const normalized = normalizeMobileNumber(mobileNumber);
    return this.otpService.sendOtp(normalized);
  }

  async sendStaffActivationOtp(mobileNumber: string) {
    const normalized = normalizeMobileNumber(mobileNumber);
    const genericMessage = 'If this is an eligible staff account, an activation code has been sent.';
    const pendingStaff = await this.usersService.findPendingStaffActivation(normalized);

    if (!pendingStaff) return { message: genericMessage };

    const result = await this.otpService.sendOtp(normalized);
    return {
      message: genericMessage,
      ...(result.devOtp ? { devOtp: result.devOtp } : {}),
    };
  }

  async activateStaffAccount(
    mobileNumber: string,
    otp: string,
    password: string,
    meta?: { ipAddress?: string; userAgent?: string },
  ) {
    const normalized = normalizeMobileNumber(mobileNumber);
    const pendingStaff = await this.usersService.findPendingStaffActivation(normalized);
    if (!pendingStaff) {
      throw new UnauthorizedException('Invalid activation code or ineligible staff account');
    }

    await this.otpService.verifyOtp(normalized, otp);
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await this.usersService.setInitialStaffPassword(
      pendingStaff._id.toString(),
      passwordHash,
    );
    if (!user) {
      throw new ConflictException('Staff account has already been activated');
    }

    const tokens = await this.issueTokens(user._id.toString(), user.role, user.mobileNumber, meta);
    const freshUser = await this.usersService.findById(user._id.toString());

    return {
      message: 'Staff account activated',
      data: {
        user: this.usersService.toSafeUser(freshUser),
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        expiresIn: this.configService.get<string>('app.jwt.accessExpiresIn'),
      },
    };
  }

  async login(identifier: string, password: string, meta?: { ipAddress?: string; userAgent?: string }) {
    const user = await this.usersService.findByIdentifier(identifier);
    if (!user || !user.passwordHash) {
      throw new UnauthorizedException('Invalid username/email or password');
    }

    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid username/email or password');
    }

    if (!user.isActive) {
      throw new ForbiddenException('Your account has been deactivated');
    }

    await this.usersService.updateLastLogin(user._id.toString());
    const tokens = await this.issueTokens(user._id.toString(), user.role, user.mobileNumber, meta);
    const freshUser = await this.usersService.findById(user._id.toString());

    return {
      message: 'Login successful',
      data: {
        user: this.usersService.toSafeUser(freshUser),
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        expiresIn: this.configService.get<string>('app.jwt.accessExpiresIn'),
      },
    };
  }

  async verifyOtp(
    mobileNumber: string,
    otp: string,
    fullName?: string,
    meta?: { ipAddress?: string; userAgent?: string },
    details?: { username?: string; email?: string; password?: string },
  ) {
    const normalized = normalizeMobileNumber(mobileNumber);
    const existingUser = await this.usersService.findByMobile(normalized, Role.PATIENT);

    await this.otpService.verifyOtp(normalized, otp);
    if (existingUser && (details?.username || details?.email || details?.password)) {
      throw new ConflictException('Mobile number already registered. Please sign in with your username/email and password.');
    }

    const { user, isNew } = await this.usersService.findOrCreatePatient(
      normalized,
      fullName,
      details,
    );

    if (!user.isActive) {
      throw new ForbiddenException('Your account has been deactivated');
    }

    if (user.role === Role.PATIENT) {
      const profile = await this.patientProfileModel.findOne({ userId: user._id });
      if (!profile) {
        await this.patientProfileModel.create({ userId: user._id });
      }
      if (fullName && isNew === false && user.fullName.startsWith('Patient ')) {
        await this.usersService.updateProfile(user._id.toString(), { fullName });
      }
    }

    if (details?.username || details?.email || details?.password) {
      await this.usersService.updateProfile(user._id.toString(), {
        fullName: fullName || user.fullName,
        username: details.username,
        email: details.email,
        passwordHash: details.password ? await bcrypt.hash(details.password, 10) : user.passwordHash,
      });
    }

    await this.usersService.updateLastLogin(user._id.toString());
    const tokens = await this.issueTokens(user._id.toString(), user.role, user.mobileNumber, meta);
    const freshUser = await this.usersService.findById(user._id.toString());

    return {
      message: 'Account created successfully',
      data: {
        user: this.usersService.toSafeUser(freshUser),
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        expiresIn: this.configService.get<string>('app.jwt.accessExpiresIn'),
      },
    };
  }

  async refresh(refreshToken: string, meta?: { ipAddress?: string; userAgent?: string }) {
    const tokenHash = hashToken(refreshToken);
    const stored = await this.refreshTokenModel.findOne({
      tokenHash,
      isRevoked: false,
    });

    if (!stored || stored.expiresAt.getTime() < Date.now()) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    let payload: { sub: string; role: Role; mobileNumber: string };
    try {
      payload = await this.jwtService.verifyAsync(refreshToken, {
        secret: this.configService.get<string>('app.jwt.refreshSecret'),
      });
    } catch {
      stored.isRevoked = true;
      stored.revokedAt = new Date();
      await stored.save();
      throw new UnauthorizedException('Invalid refresh token');
    }

    const user = await this.usersService.findById(payload.sub);
    if (!user.isActive) {
      throw new ForbiddenException('Account deactivated');
    }

    // Rotate refresh token
    stored.isRevoked = true;
    stored.revokedAt = new Date();
    await stored.save();

    const tokens = await this.issueTokens(
      user._id.toString(),
      user.role,
      user.mobileNumber,
      meta,
    );

    return {
      message: 'Token refreshed',
      data: {
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        expiresIn: this.configService.get<string>('app.jwt.accessExpiresIn'),
      },
    };
  }

  async logout(refreshToken?: string, userId?: string) {
    if (refreshToken) {
      const tokenHash = hashToken(refreshToken);
      await this.refreshTokenModel.updateOne(
        { tokenHash },
        { $set: { isRevoked: true, revokedAt: new Date() } },
      );
    } else if (userId) {
      await this.refreshTokenModel.updateMany(
        { userId: toObjectId(userId), isRevoked: false },
        { $set: { isRevoked: true, revokedAt: new Date() } },
      );
    }
    return { message: 'Logged out successfully', data: null };
  }

  async me(userId: string) {
    const user = await this.usersService.findById(userId);
    return {
      message: 'Current user',
      data: this.usersService.toSafeUser(user),
    };
  }

  private async issueTokens(
    userId: string,
    role: Role,
    mobileNumber: string,
    meta?: { ipAddress?: string; userAgent?: string },
  ) {
    const jwt = this.configService.get('app.jwt') as {
      accessSecret: string;
      accessExpiresIn: string;
      refreshSecret: string;
      refreshExpiresIn: string;
    };

    const payload = { sub: userId, role, mobileNumber };

    const accessToken = await this.jwtService.signAsync(payload, {
      secret: jwt.accessSecret,
      expiresIn: jwt.accessExpiresIn as `${number}${'s' | 'm' | 'h' | 'd'}`,
    });

    // Add entropy to refresh token payload
    const refreshToken = await this.jwtService.signAsync(
      { ...payload, jti: randomBytes(16).toString('hex') },
      {
        secret: jwt.refreshSecret,
        expiresIn: jwt.refreshExpiresIn as `${number}${'s' | 'm' | 'h' | 'd'}`,
      },
    );

    const expiresAt = this.parseExpiry(jwt.refreshExpiresIn);
    await this.refreshTokenModel.create({
      userId: toObjectId(userId),
      tokenHash: hashToken(refreshToken),
      expiresAt,
      isRevoked: false,
      ipAddress: meta?.ipAddress,
      userAgent: meta?.userAgent,
    });

    return { accessToken, refreshToken };
  }

  private parseExpiry(expiresIn: string): Date {
    const match = /^(\d+)([smhd])$/.exec(expiresIn);
    if (!match) {
      return new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    }
    const value = parseInt(match[1], 10);
    const unit = match[2];
    const multipliers: Record<string, number> = {
      s: 1000,
      m: 60 * 1000,
      h: 60 * 60 * 1000,
      d: 24 * 60 * 60 * 1000,
    };
    return new Date(Date.now() + value * multipliers[unit]);
  }

  validateActiveUser(userId: string) {
    return this.usersService.findById(userId).then((user) => {
      if (!user.isActive) {
        throw new ForbiddenException('Account deactivated');
      }
      return user;
    });
  }
}
