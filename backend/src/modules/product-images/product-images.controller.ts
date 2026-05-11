import {
    Body,
    Controller,
    Delete,
    Get,
    Param,
    Patch,
    Post,
    Req,
    UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags, ApiBody } from '@nestjs/swagger';

import { ProductImagesService } from './product-images.service';
import { CreateProductImageDto } from './dto/create-product-image.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import {
    BadRequestException,
    UploadedFile,
    UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiConsumes } from '@nestjs/swagger';
import type { Multer } from 'multer';


@ApiTags('Product Images')
@Controller('products/:productId/images')
export class ProductImagesController {
    constructor(private readonly productImagesService: ProductImagesService) { }

    @ApiBearerAuth()
    @UseGuards(JwtAuthGuard)
    @ApiOperation({ summary: 'Add image to product' })
    @Post()
    addImage(
        @Param('productId') productId: string,
        @Req() req: any,
        @Body() dto: CreateProductImageDto,
    ) {
        return this.productImagesService.addImage(productId, req.user.id, dto);
    }

    @ApiOperation({ summary: 'Get product images' })
    @Get()
    findByProduct(@Param('productId') productId: string) {
        return this.productImagesService.findByProduct(productId);
    }

    @ApiBearerAuth()
    @UseGuards(JwtAuthGuard)
    @ApiOperation({ summary: 'Set product image as primary' })
    @Patch(':imageId/primary')
    setPrimary(@Param('imageId') imageId: string, @Req() req: any) {
        return this.productImagesService.setPrimary(imageId, req.user.id);
    }

    @ApiBearerAuth()
    @UseGuards(JwtAuthGuard)
    @ApiOperation({ summary: 'Delete product image' })
    @Delete(':imageId')
    remove(@Param('imageId') imageId: string, @Req() req: any) {
        return this.productImagesService.remove(imageId, req.user.id);
    }

    @ApiBearerAuth()
    @UseGuards(JwtAuthGuard)
    @ApiConsumes('multipart/form-data')
    @ApiBody({
        schema: {
            type: 'object',
            properties: {
                file: {
                    type: 'string',
                    format: 'binary',
                },
            },
        },
    })
    @ApiOperation({ summary: 'Upload image file to Cloudinary' })
    @Post('upload')
    @UseInterceptors(FileInterceptor('file'))
    uploadImage(
        @Param('productId') productId: string,
        @Req() req: any,
        @UploadedFile() file: Express.Multer.File,
    ) {
        if (!file) {
            throw new BadRequestException('Image file is required');
        }

        const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/webp'];

        if (!allowedMimeTypes.includes(file.mimetype)) {
            throw new BadRequestException('Only jpeg, png, and webp images are allowed');
        }

        const maxSize = 5 * 1024 * 1024;

        if (file.size > maxSize) {
            throw new BadRequestException('Image size must be less than 5MB');
        }

        return this.productImagesService.uploadImage(productId, req.user.id, file);
    }
}