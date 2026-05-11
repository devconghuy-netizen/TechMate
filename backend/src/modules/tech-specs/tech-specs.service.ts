import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { TechSpecs } from './entities/tech-specs.entity';
import { CreateTechSpecsDto } from './dto/create-tech-specs.dto';
import { UpdateTechSpecsDto } from './dto/update-tech-specs.dto';
import { ProductsService } from '../products/products.service';

@Injectable()
export class TechSpecsService {
  constructor(
    @InjectRepository(TechSpecs)
    private readonly techSpecsRepository: Repository<TechSpecs>,

    private readonly productsService: ProductsService,
  ) {}

  async create(sellerId: string, dto: CreateTechSpecsDto): Promise<TechSpecs> {
    const product = await this.productsService.findOne(dto.productId);

    if (product.sellerId !== sellerId) {
      throw new ForbiddenException(
        'You can only create specs for your own product',
      );
    }

    const existingSpecs = await this.techSpecsRepository.findOne({
      where: { productId: dto.productId },
    });

    if (existingSpecs) {
      throw new BadRequestException('Tech specs already exist for this product');
    }

    const techSpecs = this.techSpecsRepository.create(dto);
    return this.techSpecsRepository.save(techSpecs);
  }

  async findByProduct(productId: string): Promise<TechSpecs> {
    const techSpecs = await this.techSpecsRepository.findOne({
      where: { productId },
      relations: ['product'],
    });

    if (!techSpecs) {
      throw new NotFoundException('Tech specs not found');
    }

    return techSpecs;
  }

  async update(
    productId: string,
    sellerId: string,
    dto: UpdateTechSpecsDto,
  ): Promise<TechSpecs> {
    const product = await this.productsService.findOne(productId);

    if (product.sellerId !== sellerId) {
      throw new ForbiddenException(
        'You can only update specs for your own product',
      );
    }

    const techSpecs = await this.findByProduct(productId);

    Object.assign(techSpecs, {
      ...dto,
      productId,
    });

    return this.techSpecsRepository.save(techSpecs);
  }

  async upsert(
    productId: string,
    sellerId: string,
    dto: UpdateTechSpecsDto,
  ): Promise<TechSpecs> {
    const product = await this.productsService.findOne(productId);

    if (product.sellerId !== sellerId) {
      throw new ForbiddenException(
        'You can only manage specs for your own product',
      );
    }

    const existingSpecs = await this.techSpecsRepository.findOne({
      where: { productId },
    });

    if (existingSpecs) {
      Object.assign(existingSpecs, {
        ...dto,
        productId,
      });

      return this.techSpecsRepository.save(existingSpecs);
    }

    if (!dto.categoryType) {
      throw new BadRequestException('categoryType is required');
    }

    const techSpecs = this.techSpecsRepository.create({
      ...dto,
      productId,
    });

    return this.techSpecsRepository.save(techSpecs);
  }

  async remove(productId: string, sellerId: string) {
    const product = await this.productsService.findOne(productId);

    if (product.sellerId !== sellerId) {
      throw new ForbiddenException(
        'You can only delete specs for your own product',
      );
    }

    const techSpecs = await this.findByProduct(productId);

    await this.techSpecsRepository.remove(techSpecs);

    return {
      message: 'Tech specs deleted successfully',
    };
  }
}