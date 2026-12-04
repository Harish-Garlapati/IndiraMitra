import { Module } from '@nestjs/common';
import { UsersController } from './users.controller';
import { CryptoService } from '../common/services/crypto.service';

@Module({
  controllers: [UsersController],
  providers: [CryptoService],
})
export class UsersModule {}
