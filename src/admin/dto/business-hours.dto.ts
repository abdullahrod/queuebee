import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsInt, Min, Max, IsString, Matches, IsBoolean, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export class BusinessHoursItemDto {
  @ApiProperty({ minimum: 0, maximum: 6, description: '0=Sunday, 6=Saturday' })
  @IsInt()
  @Min(0)
  @Max(6)
  dayOfWeek: number;

  @ApiProperty({ example: '09:00', description: 'HH:MM' })
  @IsString()
  @Matches(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/)
  startTime: string;

  @ApiProperty({ example: '18:00', description: 'HH:MM' })
  @IsString()
  @Matches(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/)
  endTime: string;

  @ApiProperty({ default: false })
  @IsBoolean()
  isClosed: boolean;
}

export class PutBusinessHoursDto {
  @ApiProperty({ type: [BusinessHoursItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BusinessHoursItemDto)
  hours: BusinessHoursItemDto[];
}
