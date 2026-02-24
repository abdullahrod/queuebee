import { Controller, Delete, Param, UseGuards, NotFoundException } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { PrismaService } from '../prisma/prisma.service';

@ApiTags('admin')
@Controller('admin/timeoff')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
@ApiBearerAuth('JWT-auth')
export class AdminTimeOffDeleteController {
  constructor(private prisma: PrismaService) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete time off by id' })
  async delete(@Param('id') id: string) {
    const to = await this.prisma.timeOff.findUnique({ where: { id } });
    if (!to) throw new NotFoundException('We couldn’t find that time-off entry.');
    await this.prisma.timeOff.delete({ where: { id } });
    return { deleted: true };
  }
}
