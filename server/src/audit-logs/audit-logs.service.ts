import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { AuditLog, AuditLogDocument } from './schemas/audit-log.schema';
import { AuditAction, Role } from '../common/enums';
import { toObjectId } from '../common/utils';
import { buildPagination, getSkip } from '../common/dto/pagination.dto';

@Injectable()
export class AuditLogsService {
  constructor(
    @InjectModel(AuditLog.name)
    private readonly auditModel: Model<AuditLogDocument>,
  ) {}

  async log(input: {
    actorId: string;
    actorRole: Role;
    action: AuditAction;
    entityType: string;
    entityId?: string;
    metadata?: Record<string, unknown>;
    ipAddress?: string;
    userAgent?: string;
  }) {
    return this.auditModel.create({
      actorId: toObjectId(input.actorId),
      actorRole: input.actorRole,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId ? toObjectId(input.entityId) : undefined,
      metadata: input.metadata,
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
    });
  }

  async findAll(page = 1, limit = 20) {
    const [data, total] = await Promise.all([
      this.auditModel
        .find()
        .sort({ createdAt: -1 })
        .skip(getSkip(page, limit))
        .limit(limit)
        .populate('actorId', 'fullName role')
        .exec(),
      this.auditModel.countDocuments(),
    ]);
    return {
      message: 'Audit logs',
      data: { data, pagination: buildPagination(page, limit, total) },
    };
  }
}
