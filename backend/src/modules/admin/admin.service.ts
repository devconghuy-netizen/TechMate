import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { User, UserRole } from '../users/entities/user.entity';
import { Product, ProductStatus } from '../products/entities/product.entity';
import { Category } from '../categories/entities/category.entity';
import { Conversation } from '../conversations/entities/conversation.entity';
import { Message } from '../messages/entities/message.entity';
import { Order, OrderStatus } from '../orders/entities/order.entity';
import { Report, ReportStatus } from '../reports/entities/report.entity';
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

    @InjectRepository(Order)
    private readonly orderRepository: Repository<Order>,

    @InjectRepository(Report)
    private readonly reportRepository: Repository<Report>,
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
    // User counts (all users)
    const [totalUsers, verifiedUsers] = await Promise.all([
      this.userRepository.count(),
      this.userRepository.count({ where: { isVerified: true } }),
    ]);

    // Products — only from verified sellers
    const productStatusRaw = await this.productRepository
      .createQueryBuilder('p')
      .innerJoin('p.seller', 'seller', 'seller.isVerified = :v', { v: true })
      .select('p.status', 'status')
      .addSelect('COUNT(*)', 'count')
      .groupBy('p.status')
      .getRawMany<{ status: string; count: string }>();

    // Orders — both buyer AND seller must be verified
    const orderStatusRaw = await this.orderRepository
      .createQueryBuilder('o')
      .innerJoin('o.buyer', 'buyer', 'buyer.isVerified = :v', { v: true })
      .innerJoin('o.seller', 'seller', 'seller.isVerified = :v', { v: true })
      .select('o.status', 'status')
      .addSelect('COUNT(*)', 'count')
      .groupBy('o.status')
      .getRawMany<{ status: string; count: string }>();

    // Revenue — completed orders between verified users
    const revenueRaw = await this.orderRepository
      .createQueryBuilder('o')
      .innerJoin('o.buyer', 'buyer', 'buyer.isVerified = :v', { v: true })
      .innerJoin('o.seller', 'seller', 'seller.isVerified = :v', { v: true })
      .select('COALESCE(SUM(o.price), 0)', 'revenue')
      .where('o.status = :status', { status: OrderStatus.COMPLETED })
      .getRawOne<{ revenue: string }>();

    // Misc (unfiltered)
    const [totalCategories, totalConversations, totalMessages, totalReports, pendingReports] =
      await Promise.all([
        this.categoryRepository.count(),
        this.conversationRepository.count(),
        this.messageRepository.count(),
        this.reportRepository.count(),
        this.reportRepository.count({ where: { status: ReportStatus.PENDING } }),
      ]);

    // Aggregate product breakdown
    const productByStatus: Record<string, number> = {};
    let totalProducts = 0;
    for (const row of productStatusRaw) {
      productByStatus[row.status] = Number(row.count);
      totalProducts += Number(row.count);
    }

    // Aggregate order breakdown
    const ordersByStatus: Record<string, number> = {};
    let totalOrders = 0;
    let completedOrders = 0;
    let cancelledOrders = 0;
    for (const row of orderStatusRaw) {
      ordersByStatus[row.status] = Number(row.count);
      totalOrders += Number(row.count);
      if (row.status === OrderStatus.COMPLETED) completedOrders = Number(row.count);
      if (row.status === OrderStatus.CANCELLED) cancelledOrders = Number(row.count);
    }

    return {
      // Users
      totalUsers,
      verifiedUsers,
      // Products (verified sellers only)
      totalProducts,
      activeProducts: productByStatus[ProductStatus.ACTIVE] ?? 0,
      pendingProducts: productByStatus[ProductStatus.PENDING] ?? 0,
      hiddenProducts: productByStatus[ProductStatus.HIDDEN] ?? 0,
      soldProducts: productByStatus[ProductStatus.SOLD] ?? 0,
      rejectedProducts: productByStatus[ProductStatus.REJECTED] ?? 0,
      // Orders (verified buyers + sellers only)
      totalOrders,
      completedOrders,
      cancelledOrders,
      totalRevenue: Number(revenueRaw?.revenue ?? 0),
      ordersByStatus,
      // Reports
      totalReports,
      pendingReports,
      // Misc
      totalCategories,
      totalConversations,
      totalMessages,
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