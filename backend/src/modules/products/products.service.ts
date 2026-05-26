import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import {
  Product,
  ProductStatus,
} from './entities/product.entity';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ProductQueryDto, ProductSort } from './dto/product-query.dto';
import { CategoriesService } from '../categories/categories.service';
import { TechSpecs } from '../tech-specs/entities/tech-specs.entity';
import { Order } from '../orders/entities/order.entity';

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,

    @InjectRepository(TechSpecs)
    private readonly techSpecsRepository: Repository<TechSpecs>,

    @InjectRepository(Order)
    private readonly orderRepository: Repository<Order>,

    private readonly categoriesService: CategoriesService,
  ) { }

  async create(sellerId: string, dto: CreateProductDto): Promise<Product> {
    await this.categoriesService.findOne(dto.categoryId);

    const { techSpecs, ...productData } = dto;

    const product = this.productRepository.create({
      ...productData,
      sellerId,
      currency: dto.currency || 'VND',
      condition: dto.condition,
      status: ProductStatus.PENDING,
    });

    const savedProduct = await this.productRepository.save(product);

    if (techSpecs) {
      const specs = this.techSpecsRepository.create({
        ...techSpecs,
        productId: savedProduct.id,
      });

      await this.techSpecsRepository.save(specs);
    }

    return this.findOne(savedProduct.id);
  }

  async findAll(query: ProductQueryDto) {
    const page = query.page || 1;
    const limit = query.limit || 10;
    const skip = (page - 1) * limit;

    const qb = this.productRepository
      .createQueryBuilder('product')
      .leftJoin('product.seller', 'seller')
      .addSelect(['seller.id', 'seller.fullName', 'seller.avatarUrl', 'seller.bankId', 'seller.bankAccountNumber', 'seller.bankAccountName', 'seller.momoPhone'])
      .leftJoinAndSelect('product.category', 'category')
      .leftJoinAndSelect('product.techSpecs', 'techSpecs')
      .leftJoinAndSelect('product.images', 'images');

    if (query.search) {
      qb.andWhere(
        `(
        product.title ILIKE :search OR
        product.description ILIKE :search OR
        product.brand ILIKE :search OR
        product.modelName ILIKE :search
      )`,
        { search: `%${query.search}%` },
      );
    }

    if (query.categoryId) {
      qb.andWhere('product.categoryId = :categoryId', {
        categoryId: query.categoryId,
      });
    }

    if (query.brand) {
      qb.andWhere('product.brand ILIKE :brand', {
        brand: `%${query.brand}%`,
      });
    }

    if (query.location) {
      qb.andWhere('product.location ILIKE :location', {
        location: `%${query.location}%`,
      });
    }

    if (query.condition) {
      qb.andWhere('product.condition = :condition', {
        condition: query.condition,
      });
    }

    qb.andWhere('product.status = :status', {
      status: ProductStatus.ACTIVE,
    });

    if (query.minPrice !== undefined) {
      qb.andWhere('product.price >= :minPrice', {
        minPrice: query.minPrice,
      });
    }

    if (query.maxPrice !== undefined) {
      qb.andWhere('product.price <= :maxPrice', {
        maxPrice: query.maxPrice,
      });
    }

    if (query.ram) {
      qb.andWhere('techSpecs.ram ILIKE :ram', {
        ram: `%${query.ram}%`,
      });
    }

    if (query.cpu) {
      qb.andWhere('techSpecs.cpu ILIKE :cpu', {
        cpu: `%${query.cpu}%`,
      });
    }

    if (query.storage) {
      qb.andWhere('techSpecs.storage ILIKE :storage', {
        storage: `%${query.storage}%`,
      });
    }

    if (query.gpu) {
      qb.andWhere('techSpecs.gpu ILIKE :gpu', {
        gpu: `%${query.gpu}%`,
      });
    }

    if (query.sort === ProductSort.PRICE_ASC) {
      qb.orderBy('product.price', 'ASC');
    } else if (query.sort === ProductSort.PRICE_DESC) {
      qb.orderBy('product.price', 'DESC');
    } else {
      qb.orderBy('product.createdAt', 'DESC');
    }

    qb.skip(skip).take(limit);

    const [items, total] = await qb.getManyAndCount();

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

  async findMyProducts(userId: string, page = 1, limit = 10) {
    const [items, total] = await this.productRepository.findAndCount({
      where: { sellerId: userId },
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
      relations: ['images'],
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

  async findOne(id: string): Promise<Product & { orderCount: number }> {
    const product = await this.productRepository
      .createQueryBuilder('product')
      .leftJoin('product.seller', 'seller')
      .addSelect(['seller.id', 'seller.fullName', 'seller.avatarUrl', 'seller.bankId', 'seller.bankAccountNumber', 'seller.bankAccountName', 'seller.momoPhone'])
      .leftJoinAndSelect('product.category', 'category')
      .leftJoinAndSelect('product.techSpecs', 'techSpecs')
      .leftJoinAndSelect('product.images', 'images')
      .where('product.id = :id', { id })
      .getOne();

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    const orderCount = await this.orderRepository.count({ where: { productId: id } });

    return { ...product, orderCount };
  }

  async update(
    id: string,
    sellerId: string,
    dto: UpdateProductDto,
  ): Promise<Product> {
    const product = await this.findOne(id);

    if (product.sellerId !== sellerId) {
      throw new ForbiddenException('You can only update your own product');
    }

    if (dto.categoryId) {
      await this.categoriesService.findOne(dto.categoryId);
    }

    Object.assign(product, dto);

    return this.productRepository.save(product);
  }

  async hide(id: string, sellerId: string) {
    const product = await this.findOne(id);

    if (product.sellerId !== sellerId) {
      throw new ForbiddenException('You can only hide your own product');
    }

    product.status = ProductStatus.HIDDEN;

    await this.productRepository.save(product);

    return {
      message: 'Product hidden successfully',
    };
  }

  async remove(id: string, sellerId: string) {
    const product = await this.findOne(id);

    if (product.sellerId !== sellerId) {
      throw new ForbiddenException('You can only delete your own product');
    }

    await this.productRepository.remove(product);

    return {
      message: 'Product deleted successfully',
    };
  }

  async updateStatus(productId: string, status: ProductStatus) {
    const product = await this.productRepository.findOne({
      where: { id: productId },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    product.status = status;

    return this.productRepository.save(product);
  }
}