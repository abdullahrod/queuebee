import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { AppointmentStatus } from '@prisma/client';
import { CreateAppointmentDto } from './dto/create-appointment.dto';
import { CancelAppointmentDto } from './dto/cancel-appointment.dto';
import { RescheduleAppointmentDto } from './dto/reschedule-appointment.dto';
import { AvailabilityService } from '../availability/availability.service';

@Injectable()
export class AppointmentsService {
  constructor(
    private prisma: PrismaService,
    private config: ConfigService,
    private availabilityService: AvailabilityService,
  ) {}

  private getBufferMinutes(): number {
    return this.config.get<number>('BUFFER_MINUTES', 0);
  }

  async create(userId: string, dto: CreateAppointmentDto) {
    const service = await this.prisma.service.findUnique({
      where: { id: dto.serviceId },
    });
    if (!service || !service.isActive)
      throw new NotFoundException('We couldn’t find that service. It may have been removed or is currently unavailable.');
    const location = await this.prisma.location.findUnique({
      where: { id: dto.locationId },
    });
    if (!location || !location.isActive)
      throw new NotFoundException('We couldn’t find that location. It may have been removed or is currently unavailable.');

    const startAt = new Date(dto.startAt);
    const endAt = new Date(startAt.getTime() + service.durationMinutes * 60 * 1000);

    const slots = await this.availabilityService.getAvailableSlots(
      dto.locationId,
      dto.serviceId,
      startAt.toISOString().slice(0, 10),
    );
    const startIso = startAt.toISOString();
    if (!slots.includes(startIso)) {
      throw new BadRequestException('Sorry, that time slot is no longer available. Please pick another from the list.');
    }

    return this.prisma.appointment.create({
      data: {
        userId,
        serviceId: dto.serviceId,
        locationId: dto.locationId,
        startAt,
        endAt,
        status: AppointmentStatus.PENDING,
      },
      include: {
        service: true,
        location: true,
      },
    });
  }

  async findMyAppointments(
    userId: string,
    filters: { status?: AppointmentStatus; from?: string; to?: string; page?: number; limit?: number },
  ) {
    const page = filters.page ?? 1;
    const limit = Math.min(filters.limit ?? 20, 100);
    const where: { userId: string; status?: AppointmentStatus; startAt?: { gte?: Date; lte?: Date } } = {
      userId,
    };
    if (filters.status) where.status = filters.status;
    if (filters.from || filters.to) {
      where.startAt = {};
      if (filters.from) where.startAt.gte = new Date(filters.from);
      if (filters.to) where.startAt.lte = new Date(filters.to);
    }

    const [items, total] = await Promise.all([
      this.prisma.appointment.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { startAt: 'desc' },
        include: { service: true, location: true },
      }),
      this.prisma.appointment.count({ where }),
    ]);
    return { items, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  }

  async findOne(id: string, userId: string, isAdmin: boolean) {
    const apt = await this.prisma.appointment.findUnique({
      where: { id },
      include: { service: true, location: true, user: { select: { id: true, email: true, fullName: true } } },
    });
    if (!apt) throw new NotFoundException('We couldn’t find that appointment.');
    if (!isAdmin && apt.userId !== userId)
      throw new ForbiddenException('You can only view your own appointments.');
    return apt;
  }

  async cancel(id: string, userId: string, dto: CancelAppointmentDto, isAdmin: boolean) {
    const apt = await this.prisma.appointment.findUnique({ where: { id } });
    if (!apt) throw new NotFoundException('We couldn’t find that appointment.');
    if (!isAdmin && apt.userId !== userId)
      throw new ForbiddenException('You can only cancel your own appointments.');
    if (apt.status === AppointmentStatus.CANCELLED)
      throw new BadRequestException('This appointment is already cancelled.');

    return this.prisma.appointment.update({
      where: { id },
      data: {
        status: AppointmentStatus.CANCELLED,
        cancelReason: dto.reason ?? null,
      },
      include: { service: true, location: true },
    });
  }

  async reschedule(id: string, userId: string, dto: RescheduleAppointmentDto) {
    const apt = await this.prisma.appointment.findUnique({
      where: { id },
      include: { service: true },
    });
    if (!apt) throw new NotFoundException('We couldn’t find that appointment.');
    if (apt.userId !== userId) throw new ForbiddenException('You can only reschedule your own appointments.');
    if (apt.status === AppointmentStatus.CANCELLED)
      throw new BadRequestException('You can’t reschedule an appointment that’s already cancelled.');

    const startAt = new Date(dto.startAt);
    const endAt = new Date(startAt.getTime() + apt.service.durationMinutes * 60 * 1000);

    const slots = await this.availabilityService.getAvailableSlots(
      apt.locationId,
      apt.serviceId,
      startAt.toISOString().slice(0, 10),
    );
    if (!slots.includes(startAt.toISOString())) {
      throw new BadRequestException('Sorry, that time slot is no longer available. Please pick another from the list.');
    }

    return this.prisma.appointment.update({
      where: { id },
      data: { startAt, endAt },
      include: { service: true, location: true },
    });
  }
}
