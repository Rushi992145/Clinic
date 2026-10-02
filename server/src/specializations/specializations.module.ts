import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Specialization, SpecializationSchema } from './schemas/specialization.schema';
import { SpecializationsService } from './specializations.service';
import { SpecializationsController } from './specializations.controller';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Specialization.name, schema: SpecializationSchema },
    ]),
  ],
  controllers: [SpecializationsController],
  providers: [SpecializationsService],
  exports: [SpecializationsService, MongooseModule],
})
export class SpecializationsModule {}
