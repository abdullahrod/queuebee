import { ApiProperty } from '@nestjs/swagger';
import { IsISO8601 } from 'class-validator';

export class RescheduleAppointmentDto {
  @ApiProperty({ example: '2025-03-01T14:00:00.000Z' })
  @IsISO8601()
  startAt: string;
}
