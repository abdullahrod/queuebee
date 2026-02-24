import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsDateString, Matches } from 'class-validator';

export class AvailabilityQueryDto {
  @ApiProperty({ example: 'uuid-location-id' })
  @IsString()
  locationId: string;

  @ApiProperty({ example: 'uuid-service-id' })
  @IsString()
  serviceId: string;

  @ApiProperty({ example: '2025-03-01', description: 'Pick a date in YYYY-MM-DD format' })
  @IsDateString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'Please use a date in the format YYYY-MM-DD (e.g. 2025-03-01).' })
  date: string;
}
