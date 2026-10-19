import { ForbiddenException } from '@nestjs/common';
import { AuthService } from './auth.service';
import { Role } from '../common/enums';
import * as bcrypt from 'bcrypt';

jest.mock('bcrypt', () => ({
  hash: jest.fn().mockResolvedValue('hashed-password'),
  compare: jest.fn(),
}));

describe('AuthService staff activation', () => {
  const staffId = '6ad3b2888e29edf3473bef09';
  const pendingStaff = {
    _id: { toString: () => staffId },
    role: Role.RECEPTIONIST,
    mobileNumber: '9876543210',
  };

  const usersService = {
    findByMobile: jest.fn(),
    findPendingStaffActivation: jest.fn(),
    setInitialStaffPassword: jest.fn(),
    findById: jest.fn(),
    toSafeUser: jest.fn(),
  };
  const otpService = {
    verifyOtp: jest.fn(),
  };
  const jwtService = {
    signAsync: jest.fn(),
  };
  const configService = {
    get: jest.fn((key: string) => {
      if (key === 'app.jwt') {
        return {
          accessSecret: 'access-secret',
          accessExpiresIn: '15m',
          refreshSecret: 'refresh-secret',
          refreshExpiresIn: '7d',
        };
      }
      if (key === 'app.jwt.accessExpiresIn') return '15m';
      return undefined;
    }),
  };
  const refreshTokenModel = { create: jest.fn().mockResolvedValue({}) };
  const patientProfileModel = {};

  let service: AuthService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new AuthService(
      usersService as never,
      otpService as never,
      jwtService as never,
      configService as never,
      refreshTokenModel as never,
      patientProfileModel as never,
    );
  });

  it('does not allow staff to sign in through patient OTP verification', async () => {
    usersService.findByMobile.mockResolvedValue({ role: Role.DOCTOR });

    await expect(service.verifyOtp('9876543210', '123456')).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    expect(otpService.verifyOtp).not.toHaveBeenCalled();
  });

  it('sets the initial password and returns tokens for eligible staff', async () => {
    const safeUser = { id: staffId, role: Role.RECEPTIONIST };
    usersService.findPendingStaffActivation.mockResolvedValue(pendingStaff);
    usersService.setInitialStaffPassword.mockResolvedValue(pendingStaff);
    usersService.findById.mockResolvedValue(pendingStaff);
    usersService.toSafeUser.mockReturnValue(safeUser);
    otpService.verifyOtp.mockResolvedValue(true);
    jwtService.signAsync
      .mockResolvedValueOnce('access-token')
      .mockResolvedValueOnce('refresh-token');

    const result = await service.activateStaffAccount(
      '9876543210',
      '123456',
      'StrongPass123',
    );

    expect(otpService.verifyOtp).toHaveBeenCalledWith('9876543210', '123456');
    expect(bcrypt.hash).toHaveBeenCalledWith('StrongPass123', 10);
    expect(usersService.setInitialStaffPassword).toHaveBeenCalledWith(
      staffId,
      'hashed-password',
    );
    expect(result.data).toMatchObject({
      user: safeUser,
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
    });
  });
});