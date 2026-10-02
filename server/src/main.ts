import { NestFactory } from '@nestjs/core';
import { ValidationPipe, VersioningType, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { AppModule } from './app.module';

async function bootstrap() {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);

  const prefix = config.get<string>('app.apiPrefix') || 'api';
  const port = config.get<number>('app.port') || 3000;
  const nodeEnv = config.get<string>('app.nodeEnv') || 'development';
  const corsOrigins = config.get<string[]>('app.corsOrigins') || [];

  app.use(helmet());
  app.enableCors({
    origin: nodeEnv === 'production' ? corsOrigins : true,
    credentials: true,
  });

  app.setGlobalPrefix(prefix);
  app.enableVersioning({ type: VersioningType.URI });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Health Clinic Management API')
    .setDescription(
      'Production-ready REST + WebSocket API for in-clinic appointment management. ' +
        'Authentication: Mobile OTP + JWT. Roles: PATIENT, DOCTOR, RECEPTIONIST, ADMIN.',
    )
    .setVersion('1.0')
    .addBearerAuth()
    .addTag('Auth')
    .addTag('Patients')
    .addTag('Doctors')
    .addTag('Appointments')
    .addTag('Consultations')
    .addTag('Prescriptions')
    .addTag('Medical Reports')
    .addTag('Medical Records')
    .addTag('Notifications')
    .addTag('Feedback')
    .addTag('Admin')
    .addTag('Health')
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, document, {
    swaggerOptions: { persistAuthorization: true },
  });

  await app.listen(port);
  logger.log(`Application running on http://localhost:${port}/${prefix}/v1`);
  logger.log(`Swagger docs: http://localhost:${port}/api/docs`);
  logger.log(`WebSocket namespace: /ws`);
  logger.log(`Environment: ${nodeEnv}`);
}

bootstrap();
