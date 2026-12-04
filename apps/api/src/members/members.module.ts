import { Module } from '@nestjs/common';
import { MembersService } from './members.service';
import { MembersController } from './members.controller';
import { CryptoService } from '../common/services/crypto.service';
import { GeographyScopeService } from '../common/services/geography-scope.service';
import { AuditService } from '../common/services/audit.service';

@Module({
  controllers: [MembersController],
  providers: [MembersService, CryptoService, GeographyScopeService, AuditService],
  exports: [MembersService],
})
export class MembersModule {}
