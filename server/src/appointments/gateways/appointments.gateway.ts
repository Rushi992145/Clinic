import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { Server, Socket } from 'socket.io';
import { Role } from '../../common/enums';
import { AppointmentDocument } from '../schemas/appointment.schema';

interface SocketUser {
  userId: string;
  role: Role;
}

@WebSocketGateway({
  cors: {
    origin: process.env.CORS_ORIGINS?.split(',') || ['http://localhost:3001'],
    credentials: true,
  },
  namespace: '/ws',
})
export class AppointmentsGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server!: Server;

  private readonly logger = new Logger(AppointmentsGateway.name);

  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async handleConnection(client: Socket) {
    try {
      const token =
        (client.handshake.auth?.token as string) ||
        (client.handshake.headers.authorization?.replace('Bearer ', '') as string);

      if (!token) {
        client.disconnect();
        return;
      }

      const payload = await this.jwtService.verifyAsync<{
        sub: string;
        role: Role;
      }>(token, {
        secret: this.configService.get<string>('app.jwt.accessSecret'),
      });

      const user: SocketUser = { userId: payload.sub, role: payload.role };
      client.data.user = user;

      // Auto-join authorized rooms
      await client.join(`user:${user.userId}`);
      if (user.role === Role.DOCTOR) {
        await client.join(`doctor:${user.userId}`);
      }
      if ([Role.RECEPTIONIST, Role.ADMIN].includes(user.role)) {
        await client.join('staff');
      }

      this.logger.log(`WS connected: ${user.userId} (${user.role})`);
    } catch {
      client.disconnect();
    }
  }

  handleDisconnect(client: Socket) {
    const user = client.data.user as SocketUser | undefined;
    if (user) {
      this.logger.log(`WS disconnected: ${user.userId}`);
    }
  }

  @SubscribeMessage('join.clinic')
  async joinClinic(
    @ConnectedSocket() client: Socket,
    @MessageBody() body: { clinicId: string },
  ) {
    const user = client.data.user as SocketUser | undefined;
    if (!user) return { error: 'Unauthorized' };
    if (![Role.ADMIN, Role.RECEPTIONIST, Role.DOCTOR].includes(user.role)) {
      return { error: 'Forbidden' };
    }
    await client.join(`clinic:${body.clinicId}`);
    return { joined: `clinic:${body.clinicId}` };
  }

  emitAppointmentEvent(event: string, appointment: AppointmentDocument) {
    const payload = this.sanitize(appointment);
    this.server.to(`user:${appointment.patientId.toString()}`).emit(event, payload);
    this.server.to(`doctor:${appointment.doctorId.toString()}`).emit(event, payload);
    this.server.to(`clinic:${appointment.clinicId.toString()}`).emit(event, payload);
    this.server.to('staff').emit(event, payload);
  }

  emitQueueUpdate(clinicId: string, doctorId: string) {
    this.server.to(`clinic:${clinicId}`).emit('queue.updated', {
      clinicId,
      doctorId,
      timestamp: new Date().toISOString(),
    });
    this.server.to(`doctor:${doctorId}`).emit('queue.updated', {
      clinicId,
      doctorId,
      timestamp: new Date().toISOString(),
    });
    this.server.to('staff').emit('queue.updated', {
      clinicId,
      doctorId,
      timestamp: new Date().toISOString(),
    });
  }

  emitNotification(userId: string, notification: Record<string, unknown>) {
    this.server.to(`user:${userId}`).emit('notification.created', notification);
  }

  /** Never expose medical notes via WS */
  private sanitize(appointment: AppointmentDocument) {
    return {
      id: appointment._id.toString(),
      patientId: appointment.patientId.toString(),
      doctorId: appointment.doctorId.toString(),
      clinicId: appointment.clinicId.toString(),
      date: appointment.date,
      startTime: appointment.startTime,
      endTime: appointment.endTime,
      status: appointment.status,
      queuePosition: appointment.queuePosition,
      type: appointment.type,
    };
  }
}
