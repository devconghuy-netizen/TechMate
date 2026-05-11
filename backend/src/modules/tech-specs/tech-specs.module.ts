import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { TechSpecs } from './entities/tech-specs.entity';
import { TechSpecsService } from './tech-specs.service';
import { TechSpecsController } from './tech-specs.controller';
import { ProductsModule } from '../products/products.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([TechSpecs]),
    forwardRef(() => ProductsModule),
  ],
  providers: [TechSpecsService],
  controllers: [TechSpecsController],
  exports: [TechSpecsService, TypeOrmModule],
})
export class TechSpecsModule {}