import { ApiProperty, ApiPropertyOptional,OmitType } from '@nestjs/swagger';
import {
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ProductCondition } from '../entities/product.entity';
import { TechSpecsCategoryType } from '../../tech-specs/entities/tech-specs.entity';
import { CreateTechSpecsDto } from '../../tech-specs/dto/create-tech-specs.dto';

export class CreateProductTechSpecsDto extends OmitType(CreateTechSpecsDto, [
  'productId',
] as const) {}

export class CreateProductDto {
  @ApiProperty({ example: 'MacBook Pro M1 2020' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  title!: string;

  @ApiPropertyOptional({ example: 'MacBook Pro M1, 8GB RAM, 256GB SSD' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ example: 15000000 })
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  price!: number;

  @ApiPropertyOptional({ example: 'VND' })
  @IsOptional()
  @IsString()
  currency?: string;

  @ApiPropertyOptional({ enum: ProductCondition, example: ProductCondition.USED })
  @IsOptional()
  @IsEnum(ProductCondition)
  condition?: ProductCondition;

  @ApiPropertyOptional({ example: 'Apple' })
  @IsOptional()
  @IsString()
  brand?: string;

  @ApiPropertyOptional({ example: 'MacBook Pro M1' })
  @IsOptional()
  @IsString()
  modelName?: string;

  @ApiPropertyOptional({ example: 'Ho Chi Minh City' })
  @IsOptional()
  @IsString()
  location?: string;

  @ApiProperty({ example: 'category_uuid_here' })
  @IsString()
  @IsNotEmpty()
  categoryId!: string;

  @ApiPropertyOptional({ example: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(100)
  discountPercent?: number;

  @ApiPropertyOptional({ example: 'Giảm giá dịp cuối năm' })
  @IsOptional()
  @IsString()
  discountCondition?: string;

  @ApiPropertyOptional({
    example: {
      categoryType: TechSpecsCategoryType.LAPTOP,
      cpu: 'Apple M1',
      ram: '8GB',
      storage: '256GB SSD',
      gpu: 'Apple Integrated GPU',
      screen: '13.3 inch Retina',
      battery: 'Good battery health',
      operatingSystem: 'macOS Sonoma',
      extraSpecs: {
        color: 'Space Gray',
        ports: '2 Thunderbolt ports',
        warranty: 'No warranty',
      },
    },
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => CreateProductTechSpecsDto)
  techSpecs?: CreateProductTechSpecsDto;
}