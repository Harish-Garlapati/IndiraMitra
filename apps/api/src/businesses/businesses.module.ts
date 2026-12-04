import { Module } from '@nestjs/common';
import { BusinessesController } from './businesses.controller';
import { GeographyScopeService } from '../common/services/geography-scope.service';

@Module({
  controllers: [BusinessesController],
  providers: [GeographyScopeService],
})
export class BusinessesModule {}
