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

    // Generar access token (1 hora) y refresh token (7 días)
    const accessToken = this.jwtService.sign(payload, { expiresIn: '1h' });
    const refreshToken = this.jwtService.sign({ sub: user.id }, { expiresIn: '7d' });

    return {
      access_token: accessToken,
      refresh_token: refreshToken,
      expires_in: 3600, // 1 hora en segundos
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

  async refreshToken(refreshToken: string) {
    try {
      const payload = this.jwtService.verify(refreshToken);
      const user = await this.userRepo.findById(payload.sub);
      
      if (!user || !user.is_active || !user.has_system_access) {
        throw new UnauthorizedException('Usuario no válido');
      }

      const userWithRole = user as typeof user & { role: { name: string; permissions: string[] } };
      const newAccessToken = this.jwtService.sign({
        sub: user.id,
        email: user.email,
        role: userWithRole.role.name,
        permissions: userWithRole.role.permissions
      }, { expiresIn: '1h' });

      // Rotar refresh token
      const newRefreshToken = this.jwtService.sign({ sub: user.id }, { expiresIn: '7d' });

      return {
        access_token: newAccessToken,
        refresh_token: newRefreshToken,
        expires_in: 3600,
      };
    } catch (error) {
      throw new UnauthorizedException('Refresh token inválido o expirado');
    }
  }
}
