import {
    ForbiddenException,
    Injectable,
    NotFoundException,
    BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { ProductImage } from './entities/product-image.entity';
import { CreateProductImageDto } from './dto/create-product-image.dto';
import { ProductsService } from '../products/products.service';
import { CloudinaryService } from '../cloudinary/cloudinary.service';

@Injectable()
export class ProductImagesService {
    constructor(
        @InjectRepository(ProductImage)
        private readonly productImageRepository: Repository<ProductImage>,

        private readonly productsService: ProductsService,
        private readonly cloudinaryService: CloudinaryService,
    ) { }

    async addImage(productId: string, sellerId: string, dto: CreateProductImageDto) {
        const product = await this.productsService.findOne(productId);

        if (product.sellerId !== sellerId) {
            throw new ForbiddenException('You can only add images to your own product');
        }

        if (dto.isPrimary) {
            await this.productImageRepository.update(
                { productId },
                { isPrimary: false },
            );
        }

        const image = this.productImageRepository.create({
            productId,
            imageUrl: dto.imageUrl,
            publicId: dto.publicId,
            isPrimary: dto.isPrimary ?? false,
            sortOrder: dto.sortOrder ?? 0,
        });

        return this.productImageRepository.save(image);
    }

    async findByProduct(productId: string) {
        return this.productImageRepository.find({
            where: { productId },
            order: {
                isPrimary: 'DESC',
                sortOrder: 'ASC',
                createdAt: 'ASC',
            },
        });
    }

    async setPrimary(imageId: string, sellerId: string) {
        const image = await this.productImageRepository.findOne({
            where: { id: imageId },
            relations: ['product'],
        });

        if (!image) {
            throw new NotFoundException('Product image not found');
        }

        if (image.product.sellerId !== sellerId) {
            throw new ForbiddenException('You can only update your own product image');
        }

        await this.productImageRepository.update(
            { productId: image.productId },
            { isPrimary: false },
        );

        image.isPrimary = true;

        return this.productImageRepository.save(image);
    }

    async remove(imageId: string, sellerId: string) {
        const image = await this.productImageRepository.findOne({
            where: { id: imageId },
            relations: ['product'],
        });

        if (!image) {
            throw new NotFoundException('Product image not found');
        }

        if (image.product.sellerId !== sellerId) {
            throw new ForbiddenException('You can only delete your own product image');
        }

        if (image.publicId) {
            await this.cloudinaryService.deleteImage(image.publicId);
        }

        await this.productImageRepository.remove(image);

        return {
            message: 'Product image deleted successfully',
        };
    }

    async uploadImage(
        productId: string,
        sellerId: string,
        file: Express.Multer.File,
    ) {
        if (!file) {
            throw new BadRequestException('Image file is required');
        }

        // console.log('Uploaded file:', {
        //     originalname: file.originalname,
        //     mimetype: file.mimetype,
        //     size: file.size,
        //     hasBuffer: !!file.buffer,
        // });

        const product = await this.productsService.findOne(productId);

        if (product.sellerId !== sellerId) {
            throw new ForbiddenException('You can only upload images to your own product');
        }

        const uploadResult = await this.cloudinaryService.uploadImage(
            file,
            `techmate/products/${productId}`,
        );

        const existingImagesCount = await this.productImageRepository.count({
            where: { productId },
        });

        if (existingImagesCount >= 10) {
            throw new BadRequestException('Maximum 10 images per product');
        }

        const image = this.productImageRepository.create({
            productId,
            imageUrl: uploadResult.secure_url,
            publicId: uploadResult.public_id,
            isPrimary: existingImagesCount === 0,
            sortOrder: existingImagesCount + 1,
        });

        return this.productImageRepository.save(image);
    }
}