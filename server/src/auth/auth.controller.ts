import {
  Controller,
  Post,
  Get,
  Body,
  Req,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Request } from 'express';
import { AuthService } from './auth.service';
import {
  SendOtpDto,
  VerifyOtpDto,
  RefreshTokenDto,
  LoginDto,
  StaffActivationDto,
} from './dto/auth.dto';
import { Public, CurrentUser } from '../common/decorators';
import type { AuthUser } from '../common/decorators';

@ApiTags('Auth')
@Controller({ path: 'auth', version: '1' })
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('send-otp')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @ApiOperation({ summary: 'Send OTP to mobile number' })
  sendOtp(@Body() dto: SendOtpDto) {
    return this.authService.sendOtp(dto.mobileNumber);
  }

  @Public()
  @Post('staff/activation/send-otp')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @ApiOperation({ summary: 'Send an activation OTP to an eligible staff account' })
  sendStaffActivationOtp(@Body() dto: SendOtpDto) {
    return this.authService.sendStaffActivationOtp(dto.mobileNumber);
  }

  @Public()
  @Post('staff/activation/complete')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({ summary: 'Verify staff activation OTP and set the initial password' })
  activateStaffAccount(@Body() dto: StaffActivationDto, @Req() req: Request) {
    return this.authService.activateStaffAccount(
      dto.mobileNumber,
      dto.otp,
      dto.password,
      { ipAddress: req.ip, userAgent: req.headers['user-agent'] },
    );
  }

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({ summary: 'Login with username/email and password' })
  login(@Body() dto: LoginDto, @Req() req: Request) {
    return this.authService.login(dto.identifier, dto.password, {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Public()
  @Post('verify-otp')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({ summary: 'Verify OTP and create the account with username/email/password credentials' })
  verifyOtp(@Body() dto: VerifyOtpDto, @Req() req: Request) {
    return this.authService.verifyOtp(
      dto.mobileNumber,
      dto.otp,
      dto.fullName,
      {
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'],
      },
      {
        username: dto.username,
        email: dto.email,
        password: dto.password,
      },
    );
  }

  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Refresh access token' })
  refresh(@Body() dto: RefreshTokenDto, @Req() req: Request) {
    return this.authService.refresh(dto.refreshToken, {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Logout and revoke refresh token' })
  logout(@Body() dto: RefreshTokenDto, @CurrentUser() user: AuthUser) {
    return this.authService.logout(dto.refreshToken, user.userId);
  }

  @Get('me')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current authenticated user' })
  me(@CurrentUser() user: AuthUser) {
    return this.authService.me(user.userId);
  }
}
