import { Injectable, ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const existing = await this.prisma.user.findFirst({
      where: {
        OR: [{ email: dto.email }, ...(dto.phone ? [{ phone: dto.phone }] : [])],
      },
    });
    if (existing) {
      throw new ConflictException(
        existing.email === dto.email
          ? 'This email is already in use. Try signing in or use a different email.'
          : 'This phone number is already in use. Try signing in or use a different number.',
      );
    }
    const passwordHash = await bcrypt.hash(dto.password, 10);
    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        passwordHash,
        fullName: dto.fullName,
        phone: dto.phone ?? undefined,
        role: 'USER',
      },
    });
    const token = this.jwt.sign({ sub: user.id, email: user.email });
    return { token, user: this.sanitizeUser(user) };
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    if (!user || !user.isActive) {
      throw new UnauthorizedException('We couldn’t find an account with that email. Check the address or sign up.');
    }
    const ok = await bcrypt.compare(dto.password, user.passwordHash);
    if (!ok) throw new UnauthorizedException('That password doesn’t match. Please try again.');
    const token = this.jwt.sign({ sub: user.id, email: user.email });
    return { token, user: this.sanitizeUser(user) };
  }

  private sanitizeUser(user: { id: string; email: string; fullName: string; phone: string | null; role: string; isActive: boolean; createdAt: Date; updatedAt: Date }) {
    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      phone: user.phone,
      role: user.role,
      isActive: user.isActive,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }
}
