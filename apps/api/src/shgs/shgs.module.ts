import { Module } from '@nestjs/common';
import { ShgsService } from './shgs.service';
import { ShgsController } from './shgs.controller';

@Module({
  controllers: [ShgsController],
  providers: [ShgsService],
  exports: [ShgsService],
})
export class ShgsModule {}
