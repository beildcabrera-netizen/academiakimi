import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { AuthController } from './controllers/auth.controller';
import { RolesController } from './controllers/roles.controller';
import { UsersController } from './controllers/users.controller';
import { AuthService } from './services/auth.service';
import { RolesService } from './services/roles.service';
import { UsersService } from './services/users.service';
import { PasswordService } from './services/password.service';
import { UserRepository } from './repositories/user.repository';
import { RoleRepository } from './repositories/role.repository';
import { JwtStrategy } from './strategies/jwt.strategy';
import { PermissionsGuard } from './guards/permissions.guard';
import { PrismaModule } from '../../prisma/prisma.module';

@Module({
  imports: [
    PrismaModule,
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.register({
      global: true,
      secret: process.env.JWT_SECRET,
      signOptions: { expiresIn: '24h' },
    }),
  ],
  controllers: [AuthController, RolesController, UsersController],
  providers: [
    AuthService,
    RolesService,
    UsersService,
    PasswordService,
    UserRepository,
    RoleRepository,
    JwtStrategy,
    PermissionsGuard,
  ],
  exports: [UsersService, UserRepository, PasswordService],
})
export class IamModule {}
