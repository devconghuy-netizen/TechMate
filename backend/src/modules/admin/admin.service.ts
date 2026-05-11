import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { User, UserRole } from '../users/entities/user.entity';
import { Product, ProductStatus } from '../products/entities/product.entity';
import { Category } from '../categories/entities/category.entity';
import { Conversation } from '../conversations/entities/conversation.entity';
import { Message } from '../messages/entities/message.entity';
import { getPagination, buildPaginationMeta } from '../../common/utils/pagination.util';

@Injectable()
export class AdminService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,

    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,

    @InjectRepository(Category)
    private readonly categoryRepository: Repository<Category>,

    @InjectRepository(Conversation)
    private readonly conversationRepository: Repository<Conversation>,

    @InjectRepository(Message)
    private readonly messageRepository: Repository<Message>,
  ) { }

  async getUsers(page = 1, limit = 10) {
    const pagination = getPagination(page, limit);

    const [items, total] = await this.userRepository
      .createQueryBuilder('user')
      .select([
        'user.id',
        'user.email',
        'user.fullName',
        'user.avatarUrl',
        'user.phone',
        'user.isVerified',
        'user.role',
        'user.createdAt',
        'user.updatedAt',
      ])
      .orderBy('user.createdAt', 'DESC')
      .skip(pagination.skip)
      .take(pagination.limit)
      .getManyAndCount();

    return {
      data: items,
      meta: buildPaginationMeta(pagination.page, pagination.limit, total),
    };
  }
  async makeAdmin(userId: string) {
    const user = await this.userRepository.findOne({ where: { id: userId } });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    user.role = UserRole.ADMIN;

    return this.userRepository.save(user);
  }

  async makeUser(userId: string) {
    const user = await this.userRepository.findOne({ where: { id: userId } });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    user.role = UserRole.USER;

    return this.userRepository.save(user);
  }

  async getProducts(page = 1, limit = 10) {
    const pagination = getPagination(page, limit);

    const [items, total] = await this.productRepository.findAndCount({
      relations: ['seller', 'category', 'techSpecs', 'images'],
      order: {
        createdAt: 'DESC',
      },
      skip: pagination.skip,
      take: pagination.limit,
    });

    return {
      data: items,
      meta: buildPaginationMeta(pagination.page, pagination.limit, total),
    };
  }

  async hideProduct(productId: string) {
    const product = await this.productRepository.findOne({
      where: { id: productId },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    product.status = ProductStatus.HIDDEN;

    return this.productRepository.save(product);
  }

  async approveProduct(productId: string) {
    const product = await this.productRepository.findOne({
      where: { id: productId },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    product.status = ProductStatus.ACTIVE;

    return this.productRepository.save(product);
  }

  async deleteProduct(productId: string) {
    const product = await this.productRepository.findOne({
      where: { id: productId },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    await this.productRepository.remove(product);

    return {
      message: 'Product deleted successfully',
    };
  }

  async getStats() {
    const [
      usersCount,
      productsCount,
      activeProductsCount,
      hiddenProductsCount,
      soldProductsCount,
      categoriesCount,
      conversationsCount,
      messagesCount,
    ] = await Promise.all([
      this.userRepository.count(),
      this.productRepository.count(),
      this.productRepository.count({ where: { status: ProductStatus.ACTIVE } }),
      this.productRepository.count({ where: { status: ProductStatus.HIDDEN } }),
      this.productRepository.count({ where: { status: ProductStatus.SOLD } }),
      this.categoryRepository.count(),
      this.conversationRepository.count(),
      this.messageRepository.count(),
    ]);

    return {
      usersCount,
      productsCount,
      activeProductsCount,
      hiddenProductsCount,
      soldProductsCount,
      categoriesCount,
      conversationsCount,
      messagesCount,
    };
  }

  async rejectProduct(productId: string) {
    const product = await this.productRepository.findOne({
      where: { id: productId },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    product.status = ProductStatus.REJECTED;

    return this.productRepository.save(product);
  }

  async pendingProduct(productId: string) {
    const product = await this.productRepository.findOne({
      where: { id: productId },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    product.status = ProductStatus.PENDING;

    return this.productRepository.save(product);
  }
}