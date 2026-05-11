import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { WishlistItem } from './entities/wishlist-item.entity';
import { WishlistService } from './wishlist.service';
import { WishlistController } from './wishlist.controller';
import { ProductsModule } from '../products/products.module';

@Module({
  imports: [TypeOrmModule.forFeature([WishlistItem]), ProductsModule],
  providers: [WishlistService],
  controllers: [WishlistController],
})
export class WishlistModule {}