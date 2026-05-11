import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, Repository } from 'typeorm';

import { Conversation } from './entities/conversation.entity';
import { ConversationParticipant } from './entities/conversation-participant.entity';
import { ProductsService } from '../products/products.service';
import { Message } from '../messages/entities/message.entity';

@Injectable()
export class ConversationsService {
  constructor(
    @InjectRepository(Conversation)
    private readonly conversationRepository: Repository<Conversation>,

    @InjectRepository(ConversationParticipant)
    private readonly participantRepository: Repository<ConversationParticipant>,

    private readonly productsService: ProductsService,
  ) {}

  async startConversation(buyerId: string, productId: string) {
    const product = await this.productsService.findOne(productId);

    if (product.sellerId === buyerId) {
      throw new BadRequestException('You cannot start conversation with yourself');
    }

    const sellerId = product.sellerId;

    const existing = await this.conversationRepository
      .createQueryBuilder('conversation')
      .innerJoin('conversation.participants', 'p1', 'p1.userId = :buyerId', {
        buyerId,
      })
      .innerJoin('conversation.participants', 'p2', 'p2.userId = :sellerId', {
        sellerId,
      })
      .where('conversation.productId = :productId', { productId })
      .getOne();

    if (existing) {
      return this.findOneForUser(existing.id, buyerId);
    }

    const conversation = await this.conversationRepository.save(
      this.conversationRepository.create({ productId }),
    );

    await this.participantRepository.save([
      this.participantRepository.create({
        conversationId: conversation.id,
        userId: buyerId,
      }),
      this.participantRepository.create({
        conversationId: conversation.id,
        userId: sellerId,
      }),
    ]);

    return this.findOneForUser(conversation.id, buyerId);
  }

  async findMyConversations(userId: string) {
    const conversations = await this.conversationRepository
      .createQueryBuilder('conversation')
      .innerJoin('conversation.participants', 'me', 'me.userId = :userId', {
        userId,
      })
      .leftJoinAndSelect('conversation.product', 'product')
      .leftJoinAndSelect('product.images', 'images')
      .leftJoinAndSelect('conversation.participants', 'participants')
      .leftJoin('participants.user', 'user')
      .addSelect([
        'user.id',
        'user.email',
        'user.fullName',
        'user.avatarUrl',
        'user.role',
      ])
      .orderBy('conversation.updatedAt', 'DESC')
      .getMany();

    const messageRepo = this.conversationRepository.manager.getRepository(Message);

    const result = await Promise.all(
      conversations.map(async (conversation) => {
        const lastMessage = await messageRepo
          .createQueryBuilder('message')
          .leftJoin('message.sender', 'sender')
          .addSelect([
            'sender.id',
            'sender.email',
            'sender.fullName',
            'sender.avatarUrl',
            'sender.role',
          ])
          .where('message.conversationId = :conversationId', {
            conversationId: conversation.id,
          })
          .orderBy('message.createdAt', 'DESC')
          .getOne();

        const unreadCount = await messageRepo.count({
          where: {
            conversationId: conversation.id,
            isRead: false,
            senderId: Not(userId),
          },
        });

        return {
          ...conversation,
          lastMessage,
          unreadCount,
        };
      }),
    );

    return result;
  }

  async findOneForUser(conversationId: string, userId: string) {
    const isParticipant = await this.participantRepository.findOne({
      where: {
        conversationId,
        userId,
      },
    });

    if (!isParticipant) {
      throw new ForbiddenException('You are not a participant of this conversation');
    }

    const conversation = await this.conversationRepository
      .createQueryBuilder('conversation')
      .leftJoinAndSelect('conversation.product', 'product')
      .leftJoinAndSelect('product.images', 'images')
      .leftJoinAndSelect('conversation.participants', 'participants')
      .leftJoin('participants.user', 'user')
      .addSelect([
        'user.id',
        'user.email',
        'user.fullName',
        'user.avatarUrl',
        'user.role',
      ])
      .where('conversation.id = :conversationId', { conversationId })
      .getOne();

    if (!conversation) {
      throw new NotFoundException('Conversation not found');
    }

    return conversation;
  }

  async isParticipant(conversationId: string, userId: string) {
    const participant = await this.participantRepository.findOne({
      where: { conversationId, userId },
    });

    return !!participant;
  }

  async touch(conversationId: string) {
    await this.conversationRepository.update(conversationId, {
      updatedAt: new Date(),
    });
  }
}