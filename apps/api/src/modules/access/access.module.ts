import { Module } from '@nestjs/common';
import { AccessController } from './access.controller';
import { AccessService } from './access.service';
import { AccessGateway } from './access.gateway';
import { IamModule } from '../iam/iam.module';
import { PrismaModule } from '../../prisma/prisma.module';

@Module({
  imports: [IamModule, PrismaModule],
  controllers: [AccessController],
  providers: [AccessService, AccessGateway],
  exports: [AccessService, AccessGateway],
})
export class AccessModule {}
