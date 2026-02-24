import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsString, MinLength, IsOptional, Matches } from 'class-validator';

export class RegisterDto {
  @ApiProperty({ example: 'user@example.com' })
  @IsEmail({}, { message: 'Please enter a valid email address.' })
  email: string;

  @ApiProperty({ example: 'SecurePass123!', minLength: 8 })
  @IsString()
  @MinLength(8, { message: 'Please use a password with at least 8 characters.' })
  password: string;

  @ApiProperty({ example: 'John Doe' })
  @IsString()
  @MinLength(2, { message: 'Please enter your full name (at least 2 characters).' })
  fullName: string;

  @ApiPropertyOptional({ example: '+40123456789' })
  @IsOptional()
  @IsString()
  @Matches(/^\+?[0-9\s-]+$/, { message: 'Please enter a valid phone number (digits, spaces, or dashes only).' })
  phone?: string;
}
