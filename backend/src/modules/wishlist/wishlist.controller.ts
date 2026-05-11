import {
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { WishlistService } from './wishlist.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('Wishlist')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('wishlist')
export class WishlistController {
  constructor(private readonly wishlistService: WishlistService) {}

  @ApiOperation({ summary: 'Get my wishlist' })
  @Get()
  findMyWishlist(@Req() req: any) {
    return this.wishlistService.findMyWishlist(req.user.id);
  }

  @ApiOperation({ summary: 'Count my wishlist items' })
  @Get('count')
  count(@Req() req: any) {
    return this.wishlistService.count(req.user.id);
  }

  @ApiOperation({ summary: 'Get my wishlist with pagination' })
  @Get('paginated')
  findMyWishlistPaginated(
    @Req() req: any,
    @Query('page') page = '1',
    @Query('limit') limit = '10',
  ) {
    return this.wishlistService.findMyWishlistPaginated(
      req.user.id,
      Number(page),
      Number(limit),
    );
  }

  @ApiOperation({ summary: 'Check product is in wishlist' })
  @Get('check/:productId')
  check(@Req() req: any, @Param('productId') productId: string) {
    return this.wishlistService.check(req.user.id, productId);
  }

  @ApiOperation({ summary: 'Toggle product in wishlist' })
  @Post('toggle/:productId')
  toggle(@Req() req: any, @Param('productId') productId: string) {
    return this.wishlistService.toggle(req.user.id, productId);
  }

  @ApiOperation({ summary: 'Add product to wishlist' })
  @Post(':productId')
  add(@Req() req: any, @Param('productId') productId: string) {
    return this.wishlistService.add(req.user.id, productId);
  }

  @ApiOperation({ summary: 'Remove product from wishlist' })
  @Delete(':productId')
  remove(@Req() req: any, @Param('productId') productId: string) {
    return this.wishlistService.remove(req.user.id, productId);
  }
}