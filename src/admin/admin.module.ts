import { Module } from '@nestjs/common';
import { AdminServicesController } from './admin-services.controller';
import { AdminLocationsController } from './admin-locations.controller';
import { AdminBusinessHoursController } from './admin-business-hours.controller';
import { AdminTimeOffController } from './admin-timeoff.controller';
import { AdminTimeOffDeleteController } from './admin-timeoff-delete.controller';
import { AdminAppointmentsController } from './admin-appointments.controller';
import { ServicesModule } from '../services/services.module';
import { LocationsModule } from '../locations/locations.module';
import { AppointmentsModule } from '../appointments/appointments.module';
import { PrismaService } from '../prisma/prisma.service';

@Module({
  imports: [ServicesModule, LocationsModule, AppointmentsModule],
  controllers: [
    AdminServicesController,
    AdminLocationsController,
    AdminBusinessHoursController,
    AdminTimeOffController,
    AdminTimeOffDeleteController,
    AdminAppointmentsController,
  ],
  providers: [PrismaService],
})
export class AdminModule {}
