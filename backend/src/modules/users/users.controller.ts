import { Body, Controller, Get, Patch, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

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
}