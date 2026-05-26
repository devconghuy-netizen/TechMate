import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Patch,
  Post,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';

import { UsersService } from './users.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('Users')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @ApiOperation({ summary: 'Get my profile' })
  @Get('me')
  async getMyProfile(@Req() req: any) {
    const user = await this.usersService.findById(req.user.id);

    const { passwordHash, ...safeUser } = user;

    return {
      user: safeUser,
    };
  }

  @ApiOperation({ summary: 'Update my profile' })
  @Patch('me')
  async updateMyProfile(
    @Req() req: any,
    @Body() updateProfileDto: UpdateProfileDto,
  ) {
    const user = await this.usersService.updateProfile(
      req.user.id,
      updateProfileDto,
    );

    const { passwordHash, ...safeUser } = user;

    return {
      message: 'Profile updated successfully',
      user: safeUser,
    };
  }

  @ApiOperation({ summary: 'Upload avatar' })
  @ApiConsumes('multipart/form-data')
  @Post('me/avatar')
  @UseInterceptors(FileInterceptor('file'))
  async uploadAvatar(
    @Req() req: any,
    @UploadedFile() file: Express.Multer.File,
  ) {
    if (!file) throw new BadRequestException('Image file is required');

    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.mimetype))
      throw new BadRequestException('Only jpeg, png, and webp are allowed');

    if (file.size > 5 * 1024 * 1024)
      throw new BadRequestException('Image must be less than 5MB');

    const user = await this.usersService.uploadAvatar(req.user.id, file);
    const { passwordHash, ...safeUser } = user;

    return { message: 'Avatar updated', user: safeUser };
  }
}