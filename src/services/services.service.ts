import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateServiceDto } from './dto/create-service.dto';
import { UpdateServiceDto } from './dto/update-service.dto';
import { PaginationDto } from '../common/dtos/pagination.dto';
import { paginatedResult } from '../common/dtos/pagination.dto';

@Injectable()
export class ServicesService {
  constructor(private prisma: PrismaService) {}

  async findAllPublic(pagination: PaginationDto, search?: string) {
    const { page = 1, limit = 10 } = pagination;
    const where = {
      isActive: true,
      ...(search && {
        OR: [
          { name: { contains: search, mode: 'insensitive' as const } },
          { description: { contains: search, mode: 'insensitive' as const } },
        ],
      }),
    };
    const [items, total] = await Promise.all([
      this.prisma.service.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { name: 'asc' },
      }),
      this.prisma.service.count({ where }),
    ]);
    return paginatedResult(items, total, page, limit);
  }

  async create(dto: CreateServiceDto) {
    return this.prisma.service.create({
      data: {
        name: dto.name,
        description: dto.description,
        durationMinutes: dto.durationMinutes,
      },
    });
  }

  async update(id: string, dto: UpdateServiceDto) {
    await this.getOrThrow(id);
    return this.prisma.service.update({
      where: { id },
      data: {
        name: dto.name,
        description: dto.description,
        durationMinutes: dto.durationMinutes,
        isActive: dto.isActive,
      },
    });
  }

  async softDelete(id: string) {
    await this.getOrThrow(id);
    return this.prisma.service.update({
      where: { id },
      data: { isActive: false },
    });
  }

  async getOrThrow(id: string) {
    const s = await this.prisma.service.findUnique({ where: { id } });
    if (!s) throw new NotFoundException('We couldn’t find that service.');
    return s;
  }
}
