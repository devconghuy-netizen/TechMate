import { Controller, Delete, Get, Param, Patch, UseGuards, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { AdminService } from './admin.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AdminGuard } from './guards/admin.guard';

@ApiTags('Admin')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, AdminGuard)
@Controller('admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) { }

  @ApiOperation({ summary: 'Get all users' })
  @Get('users')
  getUsers(
    @Query('page') page = '1',
    @Query('limit') limit = '10',
  ) {
    return this.adminService.getUsers(Number(page), Number(limit));
  }

  @ApiOperation({ summary: 'Make user admin' })
  @Patch('users/:id/make-admin')
  makeAdmin(@Param('id') id: string) {
    return this.adminService.makeAdmin(id);
  }

  @ApiOperation({ summary: 'Make admin back to user' })
  @Patch('users/:id/make-user')
  makeUser(@Param('id') id: string) {
    return this.adminService.makeUser(id);
  }

  @ApiOperation({ summary: 'Get all products' })
  @Get('products')
  getProducts(
    @Query('page') page = '1',
    @Query('limit') limit = '10',
  ) {
    return this.adminService.getProducts(Number(page), Number(limit));
  }

  @ApiOperation({ summary: 'Hide product' })
  @Patch('products/:id/hide')
  hideProduct(@Param('id') id: string) {
    return this.adminService.hideProduct(id);
  }

  @ApiOperation({ summary: 'Approve product' })
  @Patch('products/:id/approve')
  approveProduct(@Param('id') id: string) {
    return this.adminService.approveProduct(id);
  }

  @ApiOperation({ summary: 'Delete product' })
  @Delete('products/:id')
  deleteProduct(@Param('id') id: string) {
    return this.adminService.deleteProduct(id);
  }

  @ApiOperation({ summary: 'Get dashboard stats' })
  @Get('dashboard/stats')
  getStats() {
    return this.adminService.getStats();
  }

  @ApiOperation({ summary: 'Reject product' })
  @Patch('products/:id/reject')
  rejectProduct(@Param('id') id: string) {
    return this.adminService.rejectProduct(id);
  }

  @ApiOperation({ summary: 'Set product to pending' })
  @Patch('products/:id/pending')
  pendingProduct(@Param('id') id: string) {
    return this.adminService.pendingProduct(id);
  }
}