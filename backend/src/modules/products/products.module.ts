import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Product } from './entities/product.entity';
import { ProductsService } from './products.service';
import { ProductsController } from './products.controller';
import { CategoriesModule } from '../categories/categories.module';
import { TechSpecs } from '../tech-specs/entities/tech-specs.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Product, TechSpecs]), // 👈 THÊM TechSpecs vào đây
    CategoriesModule,
  ],
  providers: [ProductsService],
  controllers: [ProductsController],
  exports: [ProductsService],
})
export class ProductsModule {}