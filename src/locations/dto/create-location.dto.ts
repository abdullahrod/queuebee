import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional } from 'class-validator';

export class CreateLocationDto {
  @ApiProperty({ example: 'Main Salon' })
  @IsString()
  name: string;

  @ApiProperty({ example: '123 Main St' })
  @IsString()
  address: string;

  @ApiPropertyOptional({ example: 'Europe/Bucharest', default: 'Europe/Bucharest' })
  @IsOptional()
  @IsString()
  timezone?: string;
}
