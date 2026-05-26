import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Review } from './entities/review.entity';
import { CreateReviewDto } from './dto/create-review.dto';
import { ProductsService } from '../products/products.service';

@Injectable()
export class ReviewsService {
  constructor(
    @InjectRepository(Review)
    private readonly reviewRepository: Repository<Review>,

    private readonly productsService: ProductsService,
  ) {}

  async create(reviewerId: string, productId: string, dto: CreateReviewDto) {
    const product = await this.productsService.findOne(productId);

    if (product.sellerId === reviewerId) {
      throw new BadRequestException('You cannot review your own product');
    }

    const existing = await this.reviewRepository.findOne({
      where: {
        reviewerId,
        productId,
      },
    });

    if (existing) {
      throw new BadRequestException('You already reviewed this product');
    }

    const review = this.reviewRepository.create({
      reviewerId,
      sellerId: product.sellerId,
      productId,
      rating: dto.rating,
      comment: dto.comment,
    });

    const saved = await this.reviewRepository.save(review);

    return this.reviewRepository.findOne({
      where: { id: saved.id },
      relations: ['reviewer', 'product'],
    });
  }

  async findProductReviews(productId: string, page = 1, limit = 10) {
    const [items, total] = await this.reviewRepository.findAndCount({
      where: { productId },
      relations: ['reviewer'],
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return {
      data: items,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async getProductRatingStats(productId: string) {
    const [summary, countRows] = await Promise.all([
      this.reviewRepository
        .createQueryBuilder('review')
        .select('AVG(review.rating)', 'averageRating')
        .addSelect('COUNT(review.id)', 'totalReviews')
        .where('review.productId = :productId', { productId })
        .getRawOne(),

      this.reviewRepository
        .createQueryBuilder('review')
        .select('review.rating', 'rating')
        .addSelect('COUNT(review.id)', 'count')
        .where('review.productId = :productId', { productId })
        .groupBy('review.rating')
        .getRawMany(),
    ]);

    const ratingCounts: Record<string, number> = {};
    for (const row of countRows) {
      ratingCounts[String(row.rating)] = Number(row.count);
    }

    return {
      averageRating: Number(summary.averageRating || 0),
      totalReviews: Number(summary.totalReviews || 0),
      ratingCounts,
    };
  }

  async findSellerReviews(sellerId: string, page = 1, limit = 10) {
    const [items, total] = await this.reviewRepository.findAndCount({
      where: { sellerId },
      relations: ['reviewer', 'product'],
      order: {
        createdAt: 'DESC',
      },
      skip: (page - 1) * limit,
      take: limit,
    });

    const stats = await this.getSellerRatingStats(sellerId);

    return {
      data: items,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      stats,
    };
  }

  async getSellerRatingStats(sellerId: string) {
    const [summary, countRows] = await Promise.all([
      this.reviewRepository
        .createQueryBuilder('review')
        .select('AVG(review.rating)', 'averageRating')
        .addSelect('COUNT(review.id)', 'totalReviews')
        .where('review.sellerId = :sellerId', { sellerId })
        .getRawOne(),

      this.reviewRepository
        .createQueryBuilder('review')
        .select('review.rating', 'rating')
        .addSelect('COUNT(review.id)', 'count')
        .where('review.sellerId = :sellerId', { sellerId })
        .groupBy('review.rating')
        .getRawMany(),
    ]);

    const ratingCounts: Record<string, number> = {};
    for (const row of countRows) {
      ratingCounts[String(row.rating)] = Number(row.count);
    }

    return {
      averageRating: Number(summary.averageRating || 0),
      totalReviews: Number(summary.totalReviews || 0),
      ratingCounts,
    };
  }

  async findMyReviews(userId: string) {
    return this.reviewRepository.find({
      where: { reviewerId: userId },
      relations: ['seller', 'product'],
      order: {
        createdAt: 'DESC',
      },
    });
  }
}