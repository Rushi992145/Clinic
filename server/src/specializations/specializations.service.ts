import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Specialization, SpecializationDocument } from './schemas/specialization.schema';
import { CreateSpecializationDto, UpdateSpecializationDto } from './dto/specialization.dto';
import { toObjectId } from '../common/utils';

@Injectable()
export class SpecializationsService {
  constructor(
    @InjectModel(Specialization.name)
    private readonly model: Model<SpecializationDocument>,
  ) {}

  async create(dto: CreateSpecializationDto) {
    const code = dto.code.toUpperCase().trim();
    const existing = await this.model.findOne({ code, isDeleted: false });
    if (existing) throw new ConflictException('Specialization code already exists');
    const doc = await this.model.create({ ...dto, code, isActive: true });
    return { message: 'Specialization created', data: doc };
  }

  async findAll() {
    const data = await this.model.find({ isDeleted: false, isActive: true }).sort({ name: 1 });
    return { message: 'Specializations retrieved', data };
  }

  async update(id: string, dto: UpdateSpecializationDto) {
    const doc = await this.model.findOneAndUpdate(
      { _id: toObjectId(id), isDeleted: false },
      { $set: dto },
      { new: true },
    );
    if (!doc) throw new NotFoundException('Specialization not found');
    return { message: 'Specialization updated', data: doc };
  }

  async softDelete(id: string) {
    const doc = await this.model.findOneAndUpdate(
      { _id: toObjectId(id) },
      { $set: { isDeleted: true, isActive: false } },
      { new: true },
    );
    if (!doc) throw new NotFoundException('Specialization not found');
    return { message: 'Specialization deleted', data: null };
  }
}
