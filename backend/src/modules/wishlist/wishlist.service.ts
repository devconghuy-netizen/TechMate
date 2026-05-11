import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { WishlistItem } from './entities/wishlist-item.entity';
import { ProductsService } from '../products/products.service';

@Injectable()
export class WishlistService {
  constructor(
    @InjectRepository(WishlistItem)
    private readonly wishlistRepository: Repository<WishlistItem>,

    private readonly productsService: ProductsService,
  ) {}

  async add(userId: string, productId: string) {
    await this.productsService.findOne(productId);

    const existing = await this.wishlistRepository.findOne({
      where: {
        userId,
        productId,
      },
    });

    if (existing) {
      throw new BadRequestException('Product already in wishlist');
    }

    const item = this.wishlistRepository.create({
      userId,
      productId,
    });

    return this.wishlistRepository.save(item);
  }

  async remove(userId: string, productId: string) {
    const item = await this.wishlistRepository.findOne({
      where: {
        userId,
        productId,
      },
    });

    if (!item) {
      throw new NotFoundException('Wishlist item not found');
    }

    await this.wishlistRepository.remove(item);

    return {
      message: 'Product removed from wishlist successfully',
    };
  }

  async findMyWishlist(userId: string) {
    return this.wishlistRepository.find({
      where: { userId },
      relations: [
        'product',
        'product.category',
        'product.techSpecs',
        'product.images',
      ],
      order: {
        createdAt: 'DESC',
      },
    });
  }

  async check(userId: string, productId: string) {
    const item = await this.wishlistRepository.findOne({
      where: {
        userId,
        productId,
      },
    });

    return {
      isWishlisted: !!item,
    };
  }

  async toggle(userId: string, productId: string) {
  await this.productsService.findOne(productId);

  const existing = await this.wishlistRepository.findOne({
    where: { userId, productId },
  });

  if (existing) {
    await this.wishlistRepository.remove(existing);

    return {
      message: 'Product removed from wishlist',
      isWishlisted: false,
    };
  }

  const item = this.wishlistRepository.create({
    userId,
    productId,
  });

  await this.wishlistRepository.save(item);

  return {
    message: 'Product added to wishlist',
    isWishlisted: true,
  };
}

async count(userId: string) {
  const count = await this.wishlistRepository.count({
    where: { userId },
  });

  return { count };
}

async findMyWishlistPaginated(userId: string, page = 1, limit = 10) {
  const [items, total] = await this.wishlistRepository.findAndCount({
    where: { userId },
    relations: [
      'product',
      'product.category',
      'product.techSpecs',
      'product.images',
    ],
    order: {
      createdAt: 'DESC',
    },
    skip: (page - 1) * limit,
    take: limit,
  });

  return {
    data: items,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}
}