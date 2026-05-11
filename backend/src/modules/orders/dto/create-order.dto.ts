import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateOrderDto {
  @ApiPropertyOptional({ example: 'I want to buy this product.' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string;
}