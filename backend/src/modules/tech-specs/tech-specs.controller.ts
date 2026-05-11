import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { TechSpecsService } from './tech-specs.service';
import { CreateTechSpecsDto } from './dto/create-tech-specs.dto';
import { UpdateTechSpecsDto } from './dto/update-tech-specs.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('Tech Specs')
@Controller('tech-specs')
export class TechSpecsController {
  constructor(private readonly techSpecsService: TechSpecsService) {}

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Create tech specs for product' })
  @Post()
  create(@Req() req: any, @Body() dto: CreateTechSpecsDto) {
    return this.techSpecsService.create(req.user.id, dto);
  }

  @ApiOperation({ summary: 'Get tech specs by product id' })
  @Get('product/:productId')
  findByProduct(@Param('productId') productId: string) {
    return this.techSpecsService.findByProduct(productId);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Update tech specs by product id' })
  @Patch('product/:productId')
  update(
    @Param('productId') productId: string,
    @Req() req: any,
    @Body() dto: UpdateTechSpecsDto,
  ) {
    return this.techSpecsService.update(productId, req.user.id, dto);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Create or update tech specs by product id' })
  @Put('product/:productId')
  upsert(
    @Param('productId') productId: string,
    @Req() req: any,
    @Body() dto: UpdateTechSpecsDto,
  ) {
    return this.techSpecsService.upsert(productId, req.user.id, dto);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Delete tech specs by product id' })
  @Delete('product/:productId')
  remove(@Param('productId') productId: string, @Req() req: any) {
    return this.techSpecsService.remove(productId, req.user.id);
  }
}