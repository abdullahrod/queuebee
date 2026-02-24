import { Controller, Post, Body } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { Public } from '../common/decorators/public.decorator';

@ApiTags('auth')
@Controller('auth')
@Public()
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @ApiOperation({ summary: 'Create a new account' })
  @ApiResponse({ status: 201, description: 'Account created. You’ll get a token and your profile.' })
  @ApiResponse({ status: 409, description: 'That email or phone is already in use.' })
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Post('signup')
  @ApiOperation({ summary: 'Sign up – create your account' })
  @ApiResponse({ status: 201, description: 'Welcome! You’re signed up. Use the token to stay logged in.' })
  @ApiResponse({ status: 400, description: 'Validation error', schema: { example: { success: false, error: { statusCode: 400, message: 'Please enter a valid email address.', errorCode: 'VALIDATION_ERROR', details: [] }, meta: { timestamp: '2025-01-15T12:00:00.000Z', path: '/api/v1/auth/signup' } } } })
  @ApiResponse({ status: 409, description: 'That email or phone is already in use.' })
  signup(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Post('login')
  @ApiOperation({ summary: 'Sign in with email and password' })
  @ApiResponse({ status: 200, description: 'You’re signed in. Use the token for other requests.' })
  @ApiResponse({ status: 400, description: 'Validation error', schema: { example: { success: false, error: { statusCode: 400, message: 'Please enter a valid email address.', errorCode: 'VALIDATION_ERROR', details: [] }, meta: { timestamp: '2025-01-15T12:00:00.000Z', path: '/api/v1/auth/login' } } } })
  @ApiResponse({ status: 401, description: 'Invalid credentials', schema: { example: { success: false, error: { statusCode: 401, message: 'That password doesn’t match. Please try again.', errorCode: 'UNAUTHORIZED' }, meta: { timestamp: '2025-01-15T12:00:00.000Z', path: '/api/v1/auth/login' } } } })
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }
}
