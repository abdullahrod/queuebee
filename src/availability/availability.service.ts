import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { AppointmentStatus } from '@prisma/client';

export function doRangesOverlap(
  startA: Date,
  endA: Date,
  startB: Date,
  endB: Date,
  bufferMinutes: number,
): boolean {
  const buf = bufferMinutes * 60 * 1000;
  const aStart = startA.getTime() - buf;
  const aEnd = endA.getTime() + buf;
  const bStart = startB.getTime();
  const bEnd = endB.getTime();
  return aStart < bEnd && aEnd > bStart;
}

@Injectable()
export class AvailabilityService {
  constructor(
    private prisma: PrismaService,
    private config: ConfigService,
  ) {}

  private getSlotStepMinutes(): number {
    return this.config.get<number>('SLOT_STEP_MINUTES', 15);
  }

  private getBufferMinutes(): number {
    return this.config.get<number>('BUFFER_MINUTES', 0);
  }

  async getAvailableSlots(
    locationId: string,
    serviceId: string,
    dateStr: string,
  ): Promise<string[]> {
    const location = await this.prisma.location.findUnique({
      where: { id: locationId },
    });
    if (!location || !location.isActive)
      throw new NotFoundException('We couldn’t find that location. It may have been removed or is currently unavailable.');
    const service = await this.prisma.service.findUnique({
      where: { id: serviceId },
    });
    if (!service || !service.isActive)
      throw new NotFoundException('We couldn’t find that service. It may have been removed or is currently unavailable.');

    const date = new Date(dateStr + 'T00:00:00.000Z');
    if (isNaN(date.getTime())) throw new NotFoundException('Please use a valid date in YYYY-MM-DD format.');
    const dayOfWeek = date.getUTCDay();
    const tz = location.timezone || 'Europe/Bucharest';

    const hours = await this.prisma.businessHours.findUnique({
      where: { locationId_dayOfWeek: { locationId, dayOfWeek } },
    });
    if (!hours || hours.isClosed) return [];

    const [startH, startM] = hours.startTime.split(':').map(Number);
    const [endH, endM] = hours.endTime.split(':').map(Number);
    const dayStart = new Date(date);
    dayStart.setUTCHours(startH, startM, 0, 0);
    const dayEnd = new Date(date);
    dayEnd.setUTCHours(endH, endM, 0, 0);

    const rangeStart = new Date(dateStr);
    rangeStart.setUTCHours(0, 0, 0, 0);
    const rangeEnd = new Date(dateStr);
    rangeEnd.setUTCHours(23, 59, 59, 999);

    const [timeOffs, existingAppointments] = await Promise.all([
      this.prisma.timeOff.findMany({
        where: {
          locationId,
          startAt: { lt: rangeEnd },
          endAt: { gt: rangeStart },
        },
      }),
      this.prisma.appointment.findMany({
        where: {
          locationId,
          status: { not: AppointmentStatus.CANCELLED },
          startAt: { lt: rangeEnd },
          endAt: { gt: rangeStart },
        },
      }),
    ]);

    const stepMs = this.getSlotStepMinutes() * 60 * 1000;
    const durationMs = service.durationMinutes * 60 * 1000;
    const bufferMs = this.getBufferMinutes() * 60 * 1000;
    const slots: string[] = [];
    let slotStart = new Date(Math.max(dayStart.getTime(), rangeStart.getTime()));

    while (slotStart.getTime() + durationMs <= dayEnd.getTime() && slotStart < rangeEnd) {
      const slotEnd = new Date(slotStart.getTime() + durationMs);
      const slotStartWithBuf = new Date(slotStart.getTime() - bufferMs);
      const slotEndWithBuf = new Date(slotEnd.getTime() + bufferMs);

      const inTimeOff = timeOffs.some(
        (to) =>
          slotStartWithBuf.getTime() < to.endAt.getTime() &&
          slotEndWithBuf.getTime() > to.startAt.getTime(),
      );
      const overlapsBooking = existingAppointments.some(
        (apt) =>
          slotStartWithBuf.getTime() < apt.endAt.getTime() &&
          slotEndWithBuf.getTime() > apt.startAt.getTime(),
      );

      if (!inTimeOff && !overlapsBooking) {
        slots.push(slotStart.toISOString());
      }

      slotStart = new Date(slotStart.getTime() + stepMs);
    }

    return slots;
  }
}
