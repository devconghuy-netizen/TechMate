import {
    Body,
    Controller,
    Get,
    Param,
    Patch,
    Post,
    Query,
    Req,
    UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { ReportsService } from './reports.service';
import { CreateReportDto } from './dto/create-report.dto';
import { ReportStatus } from './entities/report.entity';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AdminGuard } from '../admin/guards/admin.guard';

@ApiTags('Reports')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('reports')
export class ReportsController {
    constructor(private readonly reportsService: ReportsService) { }

    @ApiOperation({ summary: 'Report product' })
    @Post('products/:productId')
    reportProduct(
        @Req() req: any,
        @Param('productId') productId: string,
        @Body() dto: CreateReportDto,
    ) {
        return this.reportsService.reportProduct(req.user.id, productId, dto);
    }

    @ApiOperation({ summary: 'Get my reports' })
    @Get('my')
    findMyReports(@Req() req: any) {
        return this.reportsService.findMyReports(req.user.id);
    }

    @ApiOperation({ summary: 'Admin get all reports' })
    @UseGuards(AdminGuard)
    @Get('admin')
    findAll(
        @Query('status') status?: ReportStatus,
        @Query('page') page = '1',
        @Query('limit') limit = '10',
    ) {
        return this.reportsService.findAll(status, Number(page), Number(limit));
    }

    @ApiOperation({ summary: 'Admin mark report as reviewed' })
    @UseGuards(AdminGuard)
    @Patch('admin/:id/review')
    markReviewed(
        @Param('id') id: string,
        @Req() req: any,
        @Body('note') note?: string,
    ) {
        return this.reportsService.markReviewed(id, req.user.id, note);
    }

    @ApiOperation({ summary: 'Admin dismiss report' })
    @UseGuards(AdminGuard)
    @Patch('admin/:id/dismiss')
    dismiss(
        @Param('id') id: string,
        @Req() req: any,
        @Body('note') note?: string,
    ) {
        return this.reportsService.dismiss(id, req.user.id, note);
    }

    @ApiOperation({ summary: 'Admin send notification to reporter' })
    @UseGuards(AdminGuard)
    @Post('admin/:id/notify')
    notifyReporter(
        @Param('id') id: string,
        @Body('message') message: string,
    ) {
        return this.reportsService.notifyReporter(id, message);
    }
}