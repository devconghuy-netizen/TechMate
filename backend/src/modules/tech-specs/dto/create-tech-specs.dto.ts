import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
} from 'class-validator';

import { TechSpecsCategoryType } from '../entities/tech-specs.entity';

export class CreateTechSpecsDto {
  @ApiProperty({ example: 'product_uuid_here' })
  @IsString()
  @IsNotEmpty()
  productId!: string;

  @ApiProperty({
    enum: TechSpecsCategoryType,
    example: TechSpecsCategoryType.LAPTOP,
  })
  @IsEnum(TechSpecsCategoryType)
  categoryType!: TechSpecsCategoryType;

  @ApiPropertyOptional({ example: 'Apple M1' })
  @IsOptional()
  @IsString()
  cpu?: string;

  @ApiPropertyOptional({ example: '8GB' })
  @IsOptional()
  @IsString()
  ram?: string;

  @ApiPropertyOptional({ example: '256GB SSD' })
  @IsOptional()
  @IsString()
  storage?: string;

  @ApiPropertyOptional({ example: 'Apple Integrated GPU' })
  @IsOptional()
  @IsString()
  gpu?: string;

  @ApiPropertyOptional({ example: '13.3 inch Retina' })
  @IsOptional()
  @IsString()
  screen?: string;

  @ApiPropertyOptional({ example: 'Good battery health' })
  @IsOptional()
  @IsString()
  battery?: string;

  @ApiPropertyOptional({ example: 'macOS Sonoma' })
  @IsOptional()
  @IsString()
  operatingSystem?: string;

  @ApiPropertyOptional({ example: 'A15 Bionic' })
  @IsOptional()
  @IsString()
  chipset?: string;

  @ApiPropertyOptional({ example: '12MP' })
  @IsOptional()
  @IsString()
  camera?: string;

  @ApiPropertyOptional({ example: 'ASUS B550' })
  @IsOptional()
  @IsString()
  motherboard?: string;

  @ApiPropertyOptional({ example: '650W' })
  @IsOptional()
  @IsString()
  powerSupply?: string;

  @ApiPropertyOptional({
    example: {
      ports: '2 Thunderbolt ports',
      color: 'Space Gray',
      warranty: 'No warranty',
    },
  })
  @IsOptional()
  @IsObject()
  extraSpecs?: Record<string, any>;
}