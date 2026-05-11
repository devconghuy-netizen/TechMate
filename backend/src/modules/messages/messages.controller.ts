import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards, Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { MessagesService } from './messages.service';
import { SendMessageDto } from './dto/send-message.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('Messages')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('conversations/:conversationId/messages')
export class MessagesController {
  constructor(private readonly messagesService: MessagesService) { }

  @ApiOperation({ summary: 'Get messages of a conversation' })
  @Get()
  findByConversation(
    @Param('conversationId') conversationId: string,
    @Req() req: any,
    @Query('page') page = '1',
    @Query('limit') limit = '20',
  ) {
    return this.messagesService.findByConversation(
      conversationId,
      req.user.id,
      Number(page),
      Number(limit),
    );
  }

  @ApiOperation({ summary: 'Send message by REST API' })
  @Post()
  sendMessage(
    @Param('conversationId') conversationId: string,
    @Req() req: any,
    @Body() dto: SendMessageDto,
  ) {
    return this.messagesService.sendMessage(conversationId, req.user.id, dto);
  }

  @ApiOperation({ summary: 'Mark messages as read' })
  @Patch('read')
  markAsRead(@Param('conversationId') conversationId: string, @Req() req: any) {
    return this.messagesService.markAsRead(conversationId, req.user.id);
  }
}