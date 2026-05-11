import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Message } from './entities/message.entity';
import { SendMessageDto } from './dto/send-message.dto';
import { ConversationsService } from '../conversations/conversations.service';
import { NotificationsService } from '../notifications/notifications.service';
import { NotificationType } from '../notifications/entities/notification.entity';
import { getPagination, buildPaginationMeta } from '../../common/utils/pagination.util';

@Injectable()
export class MessagesService {
  constructor(
    @InjectRepository(Message)
    private readonly messageRepository: Repository<Message>,

    private readonly notificationsService: NotificationsService,

    private readonly conversationsService: ConversationsService,
  ) { }

  async sendMessage(conversationId: string, senderId: string, dto: SendMessageDto) {
    const isParticipant = await this.conversationsService.isParticipant(
      conversationId,
      senderId,
    );

    if (!isParticipant) {
      throw new ForbiddenException('You are not a participant of this conversation');
    }

    const message = await this.messageRepository.save(
      this.messageRepository.create({
        conversationId,
        senderId,
        content: dto.content,
      }),
    );

    await this.conversationsService.touch(conversationId);
    const conversation = await this.conversationsService.findOneForUser(
      conversationId,
      senderId,
    );

    let notificationReceiverId: string | null = null;

    const receiver = conversation.participants.find(
      (participant) => participant.userId !== senderId,
    );

    if (receiver) {
      notificationReceiverId = receiver.userId;

      await this.notificationsService.create({
        userId: receiver.userId,
        type: NotificationType.MESSAGE,
        title: 'New message',
        message: dto.content,
        data: {
          conversationId,
          senderId,
        },
      });
    }

    const fullMessage = await this.findOne(message.id);

    return {
      ...fullMessage,
      notificationReceiverId,
    };
  }

  async findByConversation(conversationId: string, userId: string, page = 1, limit = 20) {
    const isParticipant = await this.conversationsService.isParticipant(
      conversationId,
      userId,
    );

    if (!isParticipant) {
      throw new ForbiddenException('You are not a participant of this conversation');
    }

    const pagination = getPagination(page, limit);

    const qb = this.messageRepository
      .createQueryBuilder('message')
      .leftJoin('message.sender', 'sender')
      .addSelect([
        'sender.id',
        'sender.email',
        'sender.fullName',
        'sender.avatarUrl',
        'sender.role',
      ])
      .where('message.conversationId = :conversationId', { conversationId })
      .orderBy('message.createdAt', 'DESC')
      .skip(pagination.skip)
      .take(pagination.limit);

    const [items, total] = await qb.getManyAndCount();

    return {
      data: items.reverse(),
      meta: buildPaginationMeta(pagination.page, pagination.limit, total),
    };
  }

  async findOne(id: string) {
    const message = await this.messageRepository
      .createQueryBuilder('message')
      .leftJoin('message.sender', 'sender')
      .addSelect([
        'sender.id',
        'sender.email',
        'sender.fullName',
        'sender.avatarUrl',
        'sender.role',
      ])
      .where('message.id = :id', { id })
      .getOne();

    if (!message) {
      throw new NotFoundException('Message not found');
    }

    return message;
  }

  async markAsRead(conversationId: string, userId: string) {
    const isParticipant = await this.conversationsService.isParticipant(
      conversationId,
      userId,
    );

    if (!isParticipant) {
      throw new ForbiddenException('You are not a participant of this conversation');
    }

    await this.messageRepository
      .createQueryBuilder()
      .update(Message)
      .set({ isRead: true })
      .where('conversationId = :conversationId', { conversationId })
      .andWhere('senderId != :userId', { userId })
      .andWhere('isRead = false')
      .execute();

    return {
      message: 'Messages marked as read',
    };
  }
}