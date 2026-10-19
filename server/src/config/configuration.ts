import { registerAs } from '@nestjs/config';

export default registerAs('app', () => ({
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '3000', 10),
  apiPrefix: process.env.API_PREFIX || 'api',
  apiVersion: process.env.API_VERSION || '1',
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3001',
  corsOrigins: (process.env.CORS_ORIGINS || 'http://localhost:3000,http://localhost:3001')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean),
  timezone: process.env.TIMEZONE || 'Asia/Kolkata',
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/clinic',
  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET || 'dev-access-secret-change-me-32chars',
    accessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
    refreshSecret: process.env.JWT_REFRESH_SECRET || 'dev-refresh-secret-change-me-32chars',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  },
  otp: {
    expiryMinutes: parseInt(process.env.OTP_EXPIRY_MINUTES || '5', 10),
    resendCooldownSeconds: parseInt(process.env.OTP_RESEND_COOLDOWN_SECONDS || '60', 10),
    maxAttempts: parseInt(process.env.OTP_MAX_ATTEMPTS || '5', 10),
    length: parseInt(process.env.OTP_LENGTH || '6', 10),
  },
  throttle: {
    ttl: parseInt(process.env.THROTTLE_TTL_SECONDS || '60', 10) * 1000,
    limit: parseInt(process.env.THROTTLE_LIMIT || '100', 10),
    otpTtl: parseInt(process.env.OTP_THROTTLE_TTL_SECONDS || '60', 10) * 1000,
    otpLimit: parseInt(process.env.OTP_THROTTLE_LIMIT || '5', 10),
  },
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
    folder: process.env.CLOUDINARY_FOLDER || 'clinic-medical-reports',
    maxFileSizeMb: parseInt(process.env.MAX_FILE_SIZE_MB || '10', 10),
  },
  emailjs: {
    serviceId: process.env.EMAILJS_SERVICE_ID || '',
    templateId: process.env.EMAILJS_TEMPLATE_ID || '',
    publicKey: process.env.EMAILJS_PUBLIC_KEY || '',
    privateKey: process.env.EMAILJS_PRIVATE_KEY || '',
    enabled: process.env.EMAILJS_ENABLED === 'true',
  },
  twilio: {
    accountSid: process.env.TWILIO_ACCOUNT_SID || '',
    authToken: process.env.TWILIO_AUTH_TOKEN || '',
    whatsappFrom: process.env.TWILIO_WHATSAPP_FROM || '',
    smsFrom: process.env.TWILIO_SMS_FROM || '',
    enabled: process.env.TWILIO_ENABLED === 'true',
    sendInDevelopment: process.env.TWILIO_SEND_IN_DEVELOPMENT === 'true',
    webhookUrl: process.env.TWILIO_WEBHOOK_URL || '',
    validateWebhook: process.env.TWILIO_VALIDATE_WEBHOOK !== 'false',
  },
  agent: {
    baseUrl: process.env.AGENT_BASE_URL || 'http://127.0.0.1:4100',
    internalToken: process.env.AGENT_INTERNAL_TOKEN || '',
  },
  reminders: {
    hoursBefore: (process.env.REMINDER_HOURS_BEFORE || '24,1')
      .split(',')
      .map((h) => parseInt(h.trim(), 10))
      .filter((h) => !Number.isNaN(h)),
  },
  seed: {
    adminMobile: process.env.SEED_ADMIN_MOBILE || '9999999999',
    adminName: process.env.SEED_ADMIN_NAME || 'System Admin',
  },
}));
