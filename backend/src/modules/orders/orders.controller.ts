import { Body, Controller, Get, Param, Patch, Post, Req, UseGuards, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { OrdersService } from './orders.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('Orders')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('orders')
export class OrdersController {
    constructor(private readonly ordersService: OrdersService) { }

    @ApiOperation({ summary: 'Create order for product' })
    @Post('products/:productId')
    create(
        @Req() req: any,
        @Param('productId') productId: string,
        @Body() dto: CreateOrderDto,
    ) {
        return this.ordersService.create(req.user.id, productId, dto);
    }

    @ApiOperation({ summary: 'Get my orders' })
    @Get('my')
    findMyOrders(
        @Req() req: any,
        @Query('page') page = '1',
        @Query('limit') limit = '10',
    ) {
        return this.ordersService.findMyOrders(
            req.user.id,
            Number(page),
            Number(limit),
        );
    }

    @ApiOperation({ summary: 'Get order detail' })
    @Get(':id')
    findOne(@Req() req: any, @Param('id') id: string) {
        return this.ordersService.findOne(id, req.user.id);
    }

    @ApiOperation({ summary: 'Seller confirm order' })
    @Patch(':id/confirm')
    sellerConfirm(@Req() req: any, @Param('id') id: string) {
        return this.ordersService.sellerConfirm(id, req.user.id);
    }

    @ApiOperation({ summary: 'Buyer complete order' })
    @Patch(':id/complete')
    buyerComplete(@Req() req: any, @Param('id') id: string) {
        return this.ordersService.buyerComplete(id, req.user.id);
    }

    @ApiOperation({ summary: 'Cancel order' })
    @Patch(':id/cancel')
    cancel(@Req() req: any, @Param('id') id: string) {
        return this.ordersService.cancel(id, req.user.id);
    }

    @ApiOperation({ summary: 'Buyer pay order' })
    @Patch(':id/pay')
    pay(@Req() req: any, @Param('id') id: string) {
        return this.ordersService.pay(id, req.user.id);
    }
}