import { Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { ConversationsService } from './conversations.service';
import { StartConversationDto } from './dto/start-conversation.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('Conversations')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('conversations')
export class ConversationsController {
  constructor(private readonly conversationsService: ConversationsService) {}

  @ApiOperation({ summary: 'Start conversation by product' })
  @Post('start')
  start(@Req() req: any, @Body() dto: StartConversationDto) {
    return this.conversationsService.startConversation(req.user.id, dto.productId);
  }

  @ApiOperation({ summary: 'Get my conversations' })
  @Get()
  findMyConversations(@Req() req: any) {
    return this.conversationsService.findMyConversations(req.user.id);
  }

  @ApiOperation({ summary: 'Get conversation detail' })
  @Get(':id')
  findOne(@Req() req: any, @Param('id') id: string) {
    return this.conversationsService.findOneForUser(id, req.user.id);
  }
}