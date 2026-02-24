import {
  Controller,
  Get,
  Patch,
  Param,
  Query,
  UseGuards,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { PrismaService } from '../prisma/prisma.service';
import { AppointmentStatus } from '@prisma/client';
import { paginatedResult } from '../common/dtos/pagination.dto';

@ApiTags('admin')
@Controller('admin/appointments')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
@ApiBearerAuth('JWT-auth')
export class AdminAppointmentsController {
  constructor(private prisma: PrismaService) {}

  @Get()
  @ApiOperation({ summary: 'List all appointments with filters' })
  @ApiQuery({ name: 'status', required: false, enum: AppointmentStatus })
  @ApiQuery({ name: 'from', required: false })
  @ApiQuery({ name: 'to', required: false })
  @ApiQuery({ name: 'locationId', required: false })
  @ApiQuery({ name: 'serviceId', required: false })
  @ApiQuery({ name: 'userId', required: false })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  async list(
    @Query('status') status?: AppointmentStatus,
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('locationId') locationId?: string,
    @Query('serviceId') serviceId?: string,
    @Query('userId') userId?: string,
    @Query('page') pageStr?: string,
    @Query('limit') limitStr?: string,
  ) {
    const page = Math.max(1, parseInt(pageStr ?? '1', 10));
    const limit = Math.min(100, Math.max(1, parseInt(limitStr ?? '20', 10)));
    const where: {
      status?: AppointmentStatus;
      startAt?: { gte?: Date; lte?: Date };
      locationId?: string;
      serviceId?: string;
      userId?: string;
    } = {};
    if (status) where.status = status;
    if (from || to) {
      where.startAt = {};
      if (from) where.startAt.gte = new Date(from);
      if (to) where.startAt.lte = new Date(to);
    }
    if (locationId) where.locationId = locationId;
    if (serviceId) where.serviceId = serviceId;
    if (userId) where.userId = userId;

    const [items, total] = await Promise.all([
      this.prisma.appointment.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { startAt: 'desc' },
        include: {
          service: true,
          location: true,
          user: { select: { id: true, email: true, fullName: true } },
        },
      }),
      this.prisma.appointment.count({ where }),
    ]);
    return paginatedResult(items, total, page, limit);
  }

  @Patch(':id/confirm')
  @ApiOperation({ summary: 'Confirm appointment' })
  async confirm(@Param('id') id: string) {
    return this.updateStatus(id, AppointmentStatus.CONFIRMED);
  }

  @Patch(':id/complete')
  @ApiOperation({ summary: 'Mark appointment completed' })
  async complete(@Param('id') id: string) {
    return this.updateStatus(id, AppointmentStatus.COMPLETED);
  }

  @Patch(':id/no-show')
  @ApiOperation({ summary: 'Mark appointment no-show' })
  async noShow(@Param('id') id: string) {
    return this.updateStatus(id, AppointmentStatus.NO_SHOW);
  }

  private async updateStatus(id: string, status: AppointmentStatus) {
    const apt = await this.prisma.appointment.findUnique({ where: { id } });
    if (!apt) throw new NotFoundException('We couldn’t find that appointment.');
    if (apt.status === 'CANCELLED')
      throw new BadRequestException('You can’t change the status of an appointment that’s already cancelled.');
    return this.prisma.appointment.update({
      where: { id },
      data: { status },
      include: { service: true, location: true, user: { select: { id: true, email: true, fullName: true } } },
    });
  }
}
