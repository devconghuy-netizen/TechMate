import {
    BadRequestException,
    ForbiddenException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Report, ReportStatus } from './entities/report.entity';
import { CreateReportDto } from './dto/create-report.dto';
import { ProductsService } from '../products/products.service';
import { ProductStatus } from '../products/entities/product.entity';
import { Product } from '../products/entities/product.entity';
import { getPagination, buildPaginationMeta } from '../../common/utils/pagination.util';
import { NotificationsService } from '../notifications/notifications.service';
import { NotificationType } from '../notifications/entities/notification.entity';

@Injectable()
export class ReportsService {
    constructor(
        @InjectRepository(Report)
        private readonly reportRepository: Repository<Report>,
        @InjectRepository(Product)
        private readonly productRepository: Repository<Product>,

        private readonly productsService: ProductsService,
        private readonly notificationsService: NotificationsService,
    ) { }

    async reportProduct(reporterId: string, productId: string, dto: CreateReportDto) {
        const product = await this.productsService.findOne(productId);

        if (product.sellerId === reporterId) {
            throw new BadRequestException('You cannot report your own product');
        }

        const existing = await this.reportRepository.findOne({
            where: {
                reporterId,
                productId,
                status: ReportStatus.PENDING,
            },
        });

        if (existing) {
            throw new BadRequestException('You already reported this product');
        }

        const report = this.reportRepository.create({
            reporterId,
            productId,
            reason: dto.reason,
            description: dto.description,
        });

        return this.reportRepository.save(report);
    }

    async findMyReports(userId: string) {
        return this.reportRepository.find({
            where: { reporterId: userId },
            relations: ['product'],
            order: {
                createdAt: 'DESC',
            },
        });
    }

    async findAll(status?: ReportStatus, page = 1, limit = 10) {
        const pagination = getPagination(page, limit);

        const [items, total] = await this.reportRepository.findAndCount({
            where: status ? { status } : {},
            relations: ['reporter', 'product', 'product.seller', 'reviewedBy'],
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

    async markReviewed(reportId: string, adminId: string, note?: string) {
        const report = await this.reportRepository.findOne({
            where: { id: reportId },
        });

        if (!report) {
            throw new NotFoundException('Report not found');
        }

        if (report.status !== ReportStatus.PENDING) {
            throw new BadRequestException('Report already processed');
        }

        report.status = ReportStatus.REVIEWED;
        report.reviewedById = adminId;
        report.reviewNote = note;

        await this.reportRepository.save(report);

        await this.productRepository.update(
            { id: report.productId },
            { status: ProductStatus.HIDDEN },
        );

        return {
            ...report,
            action: 'Product hidden automatically',
        };
    }

    async dismiss(reportId: string, adminId: string, note?: string) {
        const report = await this.reportRepository.findOne({
            where: { id: reportId },
        });

        if (!report) {
            throw new NotFoundException('Report not found');
        }

        if (report.status !== ReportStatus.PENDING) {
            throw new BadRequestException('Report already processed');
        }

        report.status = ReportStatus.DISMISSED;
        report.reviewedById = adminId;
        report.reviewNote = note;

        return this.reportRepository.save(report);
    }

    async notifyReporter(reportId: string, message: string) {
        const report = await this.reportRepository.findOne({
            where: { id: reportId },
            relations: ['product'],
        });

        if (!report) {
            throw new NotFoundException('Report not found');
        }

        if (!message?.trim()) {
            throw new BadRequestException('Message cannot be empty');
        }

        await this.notificationsService.create({
            userId: report.reporterId,
            type: NotificationType.SYSTEM,
            title: 'Phản hồi báo cáo sản phẩm',
            message: message.trim(),
            data: {
                reportId: report.id,
                productId: report.productId,
                productTitle: report.product?.title ?? null,
            },
        });

        report.notifiedAt = new Date();
        await this.reportRepository.save(report);

        return { success: true, notifiedAt: report.notifiedAt };
    }
}