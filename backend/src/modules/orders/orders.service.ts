import {
    BadRequestException,
    ForbiddenException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Order, OrderStatus } from './entities/order.entity';
import { CreateOrderDto } from './dto/create-order.dto';
import { ProductsService } from '../products/products.service';
import { ProductStatus } from '../products/entities/product.entity';
import { NotificationsService } from '../notifications/notifications.service';
import { NotificationType } from '../notifications/entities/notification.entity';

@Injectable()
export class OrdersService {
    constructor(
        @InjectRepository(Order)
        private readonly orderRepository: Repository<Order>,

        private readonly productsService: ProductsService,
        private readonly notificationsService: NotificationsService,
    ) { }

    async create(buyerId: string, productId: string, dto: CreateOrderDto) {
        const product = await this.productsService.findOne(productId);

        if (product.sellerId === buyerId) {
            throw new BadRequestException('You cannot buy your own product');
        }

        if (product.status !== ProductStatus.ACTIVE) {
            throw new BadRequestException('Product is not available for order');
        }

        const existing = await this.orderRepository.findOne({
            where: {
                buyerId,
                productId,
                status: OrderStatus.PENDING,
            },
        });

        if (existing) {
            throw new BadRequestException('You already have a pending order for this product');
        }

        const order = this.orderRepository.create({
            buyerId,
            sellerId: product.sellerId,
            productId,
            price: String(product.price),
            currency: product.currency,
            note: dto.note,
        });

        const savedOrder = await this.orderRepository.save(order);

        await this.notifyOrder({
            userId: savedOrder.sellerId,
            title: 'New order',
            message: 'You have a new order for your product.',
            orderId: savedOrder.id,
            productId: savedOrder.productId,
        });

        return savedOrder;
    }

    async findMyOrders(userId: string) {
        const opts = {
            relations: ['buyer', 'seller', 'product', 'product.images'],
            order: { createdAt: 'DESC' as const },
        };

        const [buyerOrders, sellerOrders] = await Promise.all([
            this.orderRepository.find({ where: { buyerId: userId }, ...opts }),
            this.orderRepository.find({ where: { sellerId: userId }, ...opts }),
        ]);

        const sanitize = (order: Order) => ({
            ...order,
            buyer: order.buyer
                ? {
                      id: order.buyer.id,
                      fullName: order.buyer.fullName,
                      phone: order.buyer.phone,
                      email: order.buyer.email,
                      avatarUrl: order.buyer.avatarUrl,
                  }
                : null,
            seller: order.seller
                ? {
                      id: order.seller.id,
                      fullName: order.seller.fullName,
                      phone: order.seller.phone,
                      avatarUrl: order.seller.avatarUrl,
                      bankId: order.seller.bankId,
                      bankAccountNumber: order.seller.bankAccountNumber,
                      bankAccountName: order.seller.bankAccountName,
                      momoPhone: order.seller.momoPhone,
                  }
                : null,
        });

        return {
            buyerOrders: buyerOrders.map(sanitize),
            sellerOrders: sellerOrders.map(sanitize),
        };
    }

    async findOne(orderId: string, userId: string) {
        const order = await this.orderRepository.findOne({
            where: { id: orderId },
            relations: ['buyer', 'seller', 'product', 'product.images'],
        });

        if (!order) {
            throw new NotFoundException('Order not found');
        }

        if (order.buyerId !== userId && order.sellerId !== userId) {
            throw new ForbiddenException('You cannot access this order');
        }

        return order;
    }

    async sellerConfirm(orderId: string, sellerId: string) {
        const order = await this.findOne(orderId, sellerId);

        if (order.sellerId !== sellerId) {
            throw new ForbiddenException('Only seller can confirm this order');
        }

        if (order.status !== OrderStatus.PAID) {
            throw new BadRequestException('Only pending order can be confirmed');
        }

        order.status = OrderStatus.CONFIRMED;

        const savedOrder = await this.orderRepository.save(order);

        await this.notifyOrder({
            userId: savedOrder.buyerId,
            title: 'Order confirmed',
            message: 'Seller has confirmed your order.',
            orderId: savedOrder.id,
            productId: savedOrder.productId,
        });

        return savedOrder;
    }

    async buyerComplete(orderId: string, buyerId: string) {
        const order = await this.findOne(orderId, buyerId);

        if (order.buyerId !== buyerId) {
            throw new ForbiddenException('Only buyer can complete this order');
        }

        if (order.status !== OrderStatus.CONFIRMED) {
            throw new BadRequestException('Only confirmed order can be completed');
        }

        order.status = OrderStatus.COMPLETED;

        const savedOrder = await this.orderRepository.save(order);

        await this.productsService.updateStatus(
            order.productId,
            ProductStatus.SOLD,
        );

        await this.notifyOrder({
            userId: savedOrder.sellerId,
            title: 'Order completed',
            message: 'Buyer has completed the order.',
            orderId: savedOrder.id,
            productId: savedOrder.productId,
        });

        return savedOrder;
    }

    async cancel(orderId: string, userId: string) {
        const order = await this.findOne(orderId, userId);

        if (order.status === OrderStatus.COMPLETED) {
            throw new BadRequestException('Completed order cannot be cancelled');
        }

        if (order.status === OrderStatus.CANCELLED) {
            throw new BadRequestException('Order already cancelled');
        }

        order.status = OrderStatus.CANCELLED;

        const savedOrder = await this.orderRepository.save(order);

        const receiverId =
            userId === savedOrder.buyerId ? savedOrder.sellerId : savedOrder.buyerId;

        await this.notifyOrder({
            userId: receiverId,
            title: 'Order cancelled',
            message: 'An order has been cancelled.',
            orderId: savedOrder.id,
            productId: savedOrder.productId,
        });

        return savedOrder;
    }

    async pay(orderId: string, buyerId: string) {
        const order = await this.findOne(orderId, buyerId);

        if (order.buyerId !== buyerId) {
            throw new ForbiddenException('Only buyer can pay this order');
        }

        if (order.status !== OrderStatus.PENDING) {
            throw new BadRequestException('Only pending order can be paid');
        }

        order.status = OrderStatus.PAID;

        const savedOrder = await this.orderRepository.save(order);

        await this.notifyOrder({
            userId: savedOrder.sellerId,
            title: 'Order paid',
            message: 'Buyer has paid for the order.',
            orderId: savedOrder.id,
            productId: savedOrder.productId,
        });

        return savedOrder;
    }
    private async notifyOrder(data: {
        userId: string;
        title: string;
        message: string;
        orderId: string;
        productId: string;
    }) {
        return this.notificationsService.create({
            userId: data.userId,
            type: NotificationType.ORDER,
            title: data.title,
            message: data.message,
            data: {
                orderId: data.orderId,
                productId: data.productId,
            },
        });
    }
}