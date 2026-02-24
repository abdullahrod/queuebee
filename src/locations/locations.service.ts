import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateLocationDto } from './dto/create-location.dto';
import { UpdateLocationDto } from './dto/update-location.dto';

@Injectable()
export class LocationsService {
  constructor(private prisma: PrismaService) {}

  async findAllPublic() {
    return this.prisma.location.findMany({
      where: { isActive: true },
      orderBy: { name: 'asc' },
    });
  }

  async create(dto: CreateLocationDto) {
    return this.prisma.location.create({
      data: {
        name: dto.name,
        address: dto.address,
        timezone: dto.timezone ?? 'Europe/Bucharest',
      },
    });
  }

  async update(id: string, dto: UpdateLocationDto) {
    await this.getOrThrow(id);
    return this.prisma.location.update({
      where: { id },
      data: {
        name: dto.name,
        address: dto.address,
        timezone: dto.timezone,
        isActive: dto.isActive,
      },
    });
  }

  async softDelete(id: string) {
    await this.getOrThrow(id);
    return this.prisma.location.update({
      where: { id },
      data: { isActive: false },
    });
  }

  async getOrThrow(id: string) {
    const loc = await this.prisma.location.findUnique({ where: { id } });
    if (!loc) throw new NotFoundException('We couldn’t find that location.');
    return loc;
  }
}
