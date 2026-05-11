import { PartialType } from '@nestjs/swagger';
import { CreateTechSpecsDto } from './create-tech-specs.dto';

export class UpdateTechSpecsDto extends PartialType(CreateTechSpecsDto) {}