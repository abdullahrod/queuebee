import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Query,
  Body,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CreateTimeOffDto } from './dto/timeoff.dto';
import { PrismaService } from '../prisma/prisma.service';
import { LocationsService } from '../locations/locations.service';

@ApiTags('admin')
@Controller('admin/locations/:locationId/timeoff')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
@ApiBearerAuth('JWT-auth')
export class AdminTimeOffController {
  constructor(
    private prisma: PrismaService,
    private locationsService: LocationsService,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Create time off for location' })
  async create(
    @Param('locationId') locationId: string,
    @Body() dto: CreateTimeOffDto,
  ) {
    await this.locationsService.getOrThrow(locationId);
    return this.prisma.timeOff.create({
      data: {
        locationId,
        startAt: new Date(dto.startAt),
        endAt: new Date(dto.endAt),
        reason: dto.reason,
      },
    });
  }

  @Get()
  @ApiOperation({ summary: 'List time off for location (optional range filter)' })
  @ApiQuery({ name: 'from', required: false })
  @ApiQuery({ name: 'to', required: false })
  async list(
    @Param('locationId') locationId: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    await this.locationsService.getOrThrow(locationId);
    const where: { locationId: string; startAt?: { gte?: Date }; endAt?: { lte?: Date } } = {
      locationId,
    };
    if (from) where.startAt = { gte: new Date(from) };
    if (to) where.endAt = { lte: new Date(to) };
    // If both from and to: overlap with [from, to] => startAt < to AND endAt > from
    if (from && to) {
      const fromDate = new Date(from);
      const toDate = new Date(to);
      return this.prisma.timeOff.findMany({
        where: {
          locationId,
          startAt: { lt: toDate },
          endAt: { gt: fromDate },
        },
        orderBy: { startAt: 'asc' },
      });
    }
    return this.prisma.timeOff.findMany({
      where,
      orderBy: { startAt: 'asc' },
    });
  }
}
