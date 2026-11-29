import { Module } from '@nestjs/common';
import { TercerosController } from './terceros.controller.js';
import { TercerosService } from './terceros.service.js';

@Module({
  controllers: [TercerosController],
  providers: [TercerosService]
})
export class TercerosModule {}
