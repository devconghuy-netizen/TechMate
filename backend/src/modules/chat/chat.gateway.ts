import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Server, Socket } from 'socket.io';

import { MessagesService } from '../messages/messages.service';
import { SendMessageDto } from '../messages/dto/send-message.dto';

type AuthSocket = Socket & {
  user?: {
    id: string;
    email: string;
    role: string;
  };
};

@WebSocketGateway({
  cors: {
    origin: '*',
  },
})
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server!: Server;

  private readonly onlineUsers = new Map<string, number>();

  constructor(
    private readonly messagesService: MessagesService,
    private readonly jwtService: JwtService,
  ) {}

  private getOnlineUserIds() {
    return Array.from(this.onlineUsers.keys());
  }

  async handleConnection(client: AuthSocket) {
    try {
      const token =
        client.handshake.auth?.token ||
        client.handshake.headers.authorization?.replace('Bearer ', '');

      if (!token) {
        throw new UnauthorizedException('Socket token missing');
      }

      const payload = await this.jwtService.verifyAsync(token);

      client.user = {
        id: payload.sub,
        email: payload.email,
        role: payload.role,
      };

      client.join(`user:${client.user.id}`);

      const currentCount = this.onlineUsers.get(client.user.id) ?? 0;
      this.onlineUsers.set(client.user.id, currentCount + 1);

      this.server.emit('onlineUsers', this.getOnlineUserIds());
      this.server.emit('userOnline', { userId: client.user.id });

    } catch {
      client.disconnect();
    }
  }

  handleDisconnect(client: AuthSocket) {
    if (!client.user) return;

    const currentCount = this.onlineUsers.get(client.user.id) ?? 0;

    if (currentCount <= 1) {
      this.onlineUsers.delete(client.user.id);
      this.server.emit('userOffline', { userId: client.user.id });
    } else {
      this.onlineUsers.set(client.user.id, currentCount - 1);
    }

    this.server.emit('onlineUsers', this.getOnlineUserIds());
  }

  // =========================
  // ✅ ONLINE USERS
  // =========================
  @SubscribeMessage('getOnlineUsers')
  getOnlineUsers() {
    return {
      onlineUserIds: this.getOnlineUserIds(),
    };
  }

  // =========================
  // ✅ JOIN ROOM
  // =========================
  @SubscribeMessage('joinConversation')
  async joinConversation(
    @MessageBody() data: { conversationId: string },
    @ConnectedSocket() client: AuthSocket,
  ) {
    if (!client.user) {
      throw new UnauthorizedException('Unauthorized socket');
    }

    client.join(data.conversationId);

    return {
      event: 'joinedConversation',
      conversationId: data.conversationId,
    };
  }

  // =========================
  // 🔥 TYPING START
  // =========================
  @SubscribeMessage('typing')
  handleTyping(
    @MessageBody() data: { conversationId: string },
    @ConnectedSocket() client: AuthSocket,
  ) {
    if (!client.user) return;

    client.to(data.conversationId).emit('userTyping', {
      userId: client.user.id,
    });
  }

  // =========================
  // 🔥 TYPING STOP
  // =========================
  @SubscribeMessage('stopTyping')
  handleStopTyping(
    @MessageBody() data: { conversationId: string },
    @ConnectedSocket() client: AuthSocket,
  ) {
    if (!client.user) return;

    client.to(data.conversationId).emit('userStopTyping', {
      userId: client.user.id,
    });
  }

  // =========================
  // SEND MESSAGE
  // =========================
  @SubscribeMessage('sendMessage')
  async sendMessage(
    @MessageBody()
    data: {
      conversationId: string;
      content: string;
    },
    @ConnectedSocket() client: AuthSocket,
  ) {
    if (!client.user) {
      throw new UnauthorizedException('Unauthorized socket');
    }

    if (!data?.conversationId || !data?.content) {
      throw new Error('conversationId and content are required');
    }

    const message = await this.messagesService.sendMessage(
      data.conversationId,
      client.user.id,
      {
        content: data.content,
      } as SendMessageDto,
    );

    this.server.to(data.conversationId).emit('newMessage', message);

    const receiverId = message.notificationReceiverId;

    if (receiverId) {
      this.server.to(`user:${receiverId}`).emit('newNotification', {
        type: 'message',
        title: 'New message',
        message: message.content,
        data: {
          conversationId: data.conversationId,
          senderId: client.user.id,
        },
      });
    }

    return message;
  }
}