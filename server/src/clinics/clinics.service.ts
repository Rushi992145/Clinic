import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Clinic, ClinicDocument } from './schemas/clinic.schema';
import { CreateClinicDto, UpdateClinicDto } from './dto/clinic.dto';
import { toObjectId } from '../common/utils';

@Injectable()
export class ClinicsService {
  constructor(
    @InjectModel(Clinic.name) private readonly clinicModel: Model<ClinicDocument>,
  ) {}

  async create(dto: CreateClinicDto) {
    const clinic = await this.clinicModel.create({
      ...dto,
      timezone: dto.timezone || 'Asia/Kolkata',
      isActive: true,
    });
    return { message: 'Clinic created', data: clinic };
  }

  async findAll() {
    const data = await this.clinicModel.find({ isDeleted: false, isActive: true });
    return { message: 'Clinics retrieved', data };
  }

  async findOne(id: string) {
    const clinic = await this.clinicModel.findOne({
      _id: toObjectId(id),
      isDeleted: false,
    });
    if (!clinic) throw new NotFoundException('Clinic not found');
    return { message: 'Clinic retrieved', data: clinic };
  }

  async update(id: string, dto: UpdateClinicDto) {
    const clinic = await this.clinicModel.findOneAndUpdate(
      { _id: toObjectId(id), isDeleted: false },
      { $set: dto },
      { new: true },
    );
    if (!clinic) throw new NotFoundException('Clinic not found');
    return { message: 'Clinic updated', data: clinic };
  }

  async remove(id: string) {
    const clinic = await this.clinicModel.findOneAndUpdate(
      { _id: toObjectId(id), isDeleted: false },
      { $set: { isDeleted: true, isActive: false } },
      { new: true },
    );
    if (!clinic) throw new NotFoundException('Clinic not found');
    return { message: 'Clinic removed', data: null };
  }

  async getDocument(id: string): Promise<ClinicDocument> {
    const clinic = await this.clinicModel.findOne({
      _id: toObjectId(id),
      isDeleted: false,
      isActive: true,
    });
    if (!clinic) throw new NotFoundException('Clinic not found');
    return clinic;
  }
}
