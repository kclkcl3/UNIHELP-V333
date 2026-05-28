import { Injectable, UnauthorizedException, ConflictException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(private prisma: PrismaService, private jwt: JwtService) {}

  async register(dto: RegisterDto) {
    const existing = await this.prisma.student.findUnique({ where: { email: dto.email } });
    if (existing) throw new ConflictException('Email already in use');

    const hash = await bcrypt.hash(dto.password, 10);
    const student = await this.prisma.student.create({
      data: {
        firstName: dto.firstName,
        lastName: dto.lastName,
        middleName: dto.middleName,
        email: dto.email,
        passwordHash: hash,
      },
    });

    const token = this.jwt.sign({ sub: student.id, email: student.email });
    return { access_token: token, student: this.sanitize(student) };
  }

  async login(dto: LoginDto) {
    const student = await this.prisma.student.findUnique({ where: { email: dto.email } });
    if (!student) throw new UnauthorizedException('Invalid credentials');

    const valid = await bcrypt.compare(dto.password, student.passwordHash);
    if (!valid) throw new UnauthorizedException('Invalid credentials');

    const token = this.jwt.sign({ sub: student.id, email: student.email });
    return { access_token: token, student: this.sanitize(student) };
  }

  private sanitize(s: any) {
    const { passwordHash, ...rest } = s;
    return rest;
  }
}
