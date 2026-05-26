import { Body, Controller, Get, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { ReviewsService } from './reviews.service';
import { CreateReviewDto } from './dto/create-review.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('Reviews')
@Controller('reviews')
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @ApiOperation({ summary: 'Create review for product seller' })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('products/:productId')
  create(
    @Req() req: any,
    @Param('productId') productId: string,
    @Body() dto: CreateReviewDto,
  ) {
    return this.reviewsService.create(req.user.id, productId, dto);
  }

  @ApiOperation({ summary: 'Get reviews for a specific product' })
  @Get('products/:productId')
  findProductReviews(
    @Param('productId') productId: string,
    @Query('page') page = '1',
    @Query('limit') limit = '10',
  ) {
    return this.reviewsService.findProductReviews(productId, Number(page), Number(limit));
  }

  @ApiOperation({ summary: 'Get rating stats for a specific product' })
  @Get('products/:productId/stats')
  getProductRatingStats(@Param('productId') productId: string) {
    return this.reviewsService.getProductRatingStats(productId);
  }

  @ApiOperation({ summary: 'Get seller reviews' })
  @Get('seller/:sellerId')
  findSellerReviews(
    @Param('sellerId') sellerId: string,
    @Query('page') page = '1',
    @Query('limit') limit = '10',
  ) {
    return this.reviewsService.findSellerReviews(
      sellerId,
      Number(page),
      Number(limit),
    );
  }

  @ApiOperation({ summary: 'Get seller rating stats' })
  @Get('seller/:sellerId/stats')
  getSellerRatingStats(@Param('sellerId') sellerId: string) {
    return this.reviewsService.getSellerRatingStats(sellerId);
  }

  @ApiOperation({ summary: 'Get my reviews' })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('my')
  findMyReviews(@Req() req: any) {
    return this.reviewsService.findMyReviews(req.user.id);
  }
}