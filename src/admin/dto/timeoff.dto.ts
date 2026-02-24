import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsISO8601, IsOptional } from 'class-validator';

export class CreateTimeOffDto {
  @ApiProperty({ example: '2025-03-01T00:00:00.000Z' })
  @IsISO8601()
  startAt: string;

  @ApiProperty({ example: '2025-03-01T23:59:59.000Z' })
  @IsISO8601()
  endAt: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  reason?: string;
}
