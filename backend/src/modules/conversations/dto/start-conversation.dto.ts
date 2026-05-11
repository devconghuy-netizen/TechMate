import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class StartConversationDto {
  @ApiProperty({ example: 'product_uuid_here' })
  @IsString()
  @IsNotEmpty()
  productId!: string;
}