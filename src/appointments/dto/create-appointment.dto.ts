import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsISO8601 } from 'class-validator';

export class CreateAppointmentDto {
  @ApiProperty()
  @IsString()
  serviceId: string;

  @ApiProperty()
  @IsString()
  locationId: string;

  @ApiProperty({ example: '2025-03-01T10:00:00.000Z' })
  @IsISO8601()
  startAt: string;
}
