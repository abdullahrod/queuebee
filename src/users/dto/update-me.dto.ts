import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional, MinLength, Matches, ValidateIf } from 'class-validator';

export class UpdateMeDto {
  @ApiPropertyOptional({ example: 'John Doe' })
  @IsOptional()
  @IsString()
  @MinLength(2, { message: 'Please enter at least 2 characters for your name.' })
  fullName?: string;

  @ApiPropertyOptional({ example: '+40123456789', nullable: true })
  @IsOptional()
  @ValidateIf((o) => o.phone != null)
  @IsString()
  @Matches(/^\+?[0-9\s-]+$/, { message: 'Please enter a valid phone number (digits, spaces, or dashes only).' })
  phone?: string | null;
}
