import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';

import { ReportReason } from '../entities/report.entity';

export class CreateReportDto {
  @ApiProperty({ enum: ReportReason, example: ReportReason.SCAM })
  @IsEnum(ReportReason)
  reason!: ReportReason;

  @ApiPropertyOptional({
    example: 'This seller asks me to pay outside the platform.',
  })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;
}