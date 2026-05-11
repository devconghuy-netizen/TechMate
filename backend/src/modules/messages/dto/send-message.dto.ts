import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class SendMessageDto {
  @ApiProperty({ example: 'Hello, is this product still available?' })
  @IsString()
  @IsNotEmpty()
  content!: string;
}