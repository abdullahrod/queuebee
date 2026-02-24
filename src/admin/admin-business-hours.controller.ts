import { Controller, Get, Put, Param, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { PutBusinessHoursDto } from './dto/business-hours.dto';
import { PrismaService } from '../prisma/prisma.service';
import { LocationsService } from '../locations/locations.service';

@ApiTags('admin')
@Controller('admin/locations/:locationId/hours')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
@ApiBearerAuth('JWT-auth')
export class AdminBusinessHoursController {
  constructor(
    private prisma: PrismaService,
    private locationsService: LocationsService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Get business hours for location' })
  async getHours(@Param('locationId') locationId: string) {
    await this.locationsService.getOrThrow(locationId);
    return this.prisma.businessHours.findMany({
      where: { locationId },
      orderBy: { dayOfWeek: 'asc' },
    });
  }

  @Put()
  @ApiOperation({ summary: 'Replace full week business hours' })
  async putHours(
    @Param('locationId') locationId: string,
    @Body() dto: PutBusinessHoursDto,
  ) {
    await this.locationsService.getOrThrow(locationId);
    await this.prisma.$transaction(async (tx) => {
      await tx.businessHours.deleteMany({ where: { locationId } });
      if (dto.hours.length > 0) {
        await tx.businessHours.createMany({
          data: dto.hours.map((h) => ({
            locationId,
            dayOfWeek: h.dayOfWeek,
            startTime: h.startTime,
            endTime: h.endTime,
            isClosed: h.isClosed,
          })),
        });
      }
    });
    return this.prisma.businessHours.findMany({
      where: { locationId },
      orderBy: { dayOfWeek: 'asc' },
    });
  }
}
