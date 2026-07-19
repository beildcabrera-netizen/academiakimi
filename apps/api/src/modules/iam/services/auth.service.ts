import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UserRepository } from '../repositories/user.repository';
import { PasswordService } from './password.service';
import { LoginDto } from '../dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    private userRepo: UserRepository,
    private passwordService: PasswordService,
    private jwtService: JwtService,
  ) {}

  async login(dto: LoginDto) {
    const user = await this.userRepo.findByEmail(dto.email);
    if (!user) throw new UnauthorizedException('Credenciales inválidas');

    const valid = await this.passwordService.compare(dto.password, user.password);
    if (!valid) throw new UnauthorizedException('Credenciales inválidas');

    if (!user.is_active) throw new UnauthorizedException('Usuario desactivado');
    if (!user.has_system_access) throw new UnauthorizedException('Sin acceso al sistema');

    const userWithRole = user as typeof user & { role: { name: string; permissions: string[] } };
    const payload = { 
      sub: user.id, 
      email: user.email, 
      role: userWithRole.role.name,
      permissions: userWithRole.role.permissions 
    };

    return {
      access_token: this.jwtService.sign(payload),
      user: {
        id: user.id,
        email: user.email,
        full_name: user.full_name,
        role: userWithRole.role.name,
        permissions: userWithRole.role.permissions,
      }
    };
  }

  async validateUser(userId: string) {
    return this.userRepo.findById(userId);
  }
}
